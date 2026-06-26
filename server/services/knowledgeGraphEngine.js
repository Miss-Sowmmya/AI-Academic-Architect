'use strict';

/**
 * KnowledgeGraphEngine
 * Builds dependency graphs, discovers subject relationships, generates learning paths.
 */

const DOMAIN_LAYER_MAP = {
  'Foundation': 1,
  'Mathematics': 1,
  'Human Sciences': 1,
  'Management': 1,
  'Database': 2,
  'Networks': 2,
  'Software Engineering': 2,
  'Security': 3,
  'Data Science': 3,
  'AI/ML': 3,
  'Cloud/DevOps': 4,
  'Research': 5,
  'Other': 2,
};

const DOMAIN_TYPE_MAP = {
  'Foundation': 'foundation',
  'Mathematics': 'foundation',
  'Database': 'core',
  'Networks': 'core',
  'Software Engineering': 'core',
  'Data Science': 'applied',
  'AI/ML': 'applied',
  'Security': 'specialization',
  'Cloud/DevOps': 'specialization',
  'Research': 'capstone',
  'Human Sciences': 'foundation',
  'Management': 'core',
  'Other': 'core',
};

const LAYER_NAMES = {
  1: 'Foundation',
  2: 'Core Computing',
  3: 'Applied Technology',
  4: 'Specialization',
  5: 'Advanced & Research',
  6: 'Capstone',
};

/**
 * Assign layer based on semester and domain
 */
const assignLayer = (subject) => {
  if (subject.semester <= 2) return 1;
  if (subject.semester <= 4) return DOMAIN_LAYER_MAP[subject.domain] || 2;
  if (subject.semester <= 6) return Math.max(DOMAIN_LAYER_MAP[subject.domain] || 3, 3);
  return 5 + (subject.type === 'project' ? 1 : 0);
};

/**
 * Compute grid positions for nodes by layer
 */
const computePositions = (nodes) => {
  const layerGroups = {};
  for (const node of nodes) {
    const l = node.layer;
    if (!layerGroups[l]) layerGroups[l] = [];
    layerGroups[l].push(node);
  }

  const X_STEP = 180;
  const Y_STEP = 80;
  const X_PADDING = 80;
  const Y_PADDING = 60;

  for (const [layer, group] of Object.entries(layerGroups)) {
    const x = X_PADDING + (parseInt(layer) - 1) * X_STEP;
    group.forEach((node, idx) => {
      node.position = {
        x,
        y: Y_PADDING + idx * Y_STEP,
      };
    });
  }

  return nodes;
};

/**
 * Build prerequisite edges from explicit prerequisites on subjects
 */
const buildExplicitEdges = (subjects) => {
  const edges = [];
  const idByName = {};
  for (const s of subjects) idByName[s.name.toLowerCase()] = s._id.toString();

  for (const subject of subjects) {
    for (const prereq of subject.prerequisites || []) {
      const sourceId = prereq.subjectId?.toString() || idByName[prereq.subjectName?.toLowerCase()];
      if (sourceId && sourceId !== subject._id.toString()) {
        edges.push({
          id: `e_${sourceId}_${subject._id}`,
          source: sourceId,
          target: subject._id.toString(),
          type: 'prerequisite',
          weight: 1.0,
          label: 'required before',
        });
      }
    }
  }
  return edges;
};

/**
 * Infer implicit edges from domain progression and semester ordering
 */
const inferImplicitEdges = (subjects, existingEdgeIds) => {
  const edges = [];
  const existing = new Set(existingEdgeIds);

  // Group by domain
  const domainGroups = {};
  for (const s of subjects) {
    if (!domainGroups[s.domain]) domainGroups[s.domain] = [];
    domainGroups[s.domain].push(s);
  }

  for (const group of Object.values(domainGroups)) {
    const sorted = group.sort((a, b) => a.semester - b.semester);
    for (let i = 0; i < sorted.length - 1; i++) {
      const src = sorted[i]._id.toString();
      const tgt = sorted[i + 1]._id.toString();
      const edgeId = `e_inferred_${src}_${tgt}`;
      if (!existing.has(edgeId) && sorted[i + 1].semester > sorted[i].semester) {
        edges.push({
          id: edgeId,
          source: src,
          target: tgt,
          type: 'recommended',
          weight: 0.6,
          label: 'recommended sequence',
        });
        existing.add(edgeId);
      }
    }
  }

  // Cross-domain edges (e.g. Math → AI/ML, Foundation → Core)
  const mathSubjects = subjects.filter((s) => s.domain === 'Mathematics');
  const aiSubjects = subjects.filter((s) => s.domain === 'AI/ML');
  for (const math of mathSubjects) {
    for (const ai of aiSubjects) {
      if (ai.semester > math.semester) {
        const edgeId = `e_cross_${math._id}_${ai._id}`;
        if (!existing.has(edgeId)) {
          edges.push({
            id: edgeId,
            source: math._id.toString(),
            target: ai._id.toString(),
            type: 'extends',
            weight: 0.7,
            label: 'mathematical foundation',
          });
          existing.add(edgeId);
        }
      }
    }
  }

  const csSubjects = subjects.filter((s) => s.domain === 'Foundation' && s.semester <= 2);
  const coreSubjects = subjects.filter((s) => ['Software Engineering', 'Database', 'Networks'].includes(s.domain) && s.semester >= 3);
  for (const cs of csSubjects) {
    for (const core of coreSubjects) {
      const edgeId = `e_found_${cs._id}_${core._id}`;
      if (!existing.has(edgeId)) {
        edges.push({ id: edgeId, source: cs._id.toString(), target: core._id.toString(), type: 'extends', weight: 0.5, label: 'builds upon' });
        existing.add(edgeId);
      }
    }
  }

  return edges;
};

/**
 * Build layer metadata
 */
const buildLayers = (nodes) => {
  const layerMap = {};
  for (const node of nodes) {
    const l = node.layer;
    if (!layerMap[l]) {
      layerMap[l] = { layerNumber: l, name: LAYER_NAMES[l] || `Layer ${l}`, nodeCount: 0, semesterMin: 99, semesterMax: 0 };
    }
    layerMap[l].nodeCount++;
    if (node.semester < layerMap[l].semesterMin) layerMap[l].semesterMin = node.semester;
    if (node.semester > layerMap[l].semesterMax) layerMap[l].semesterMax = node.semester;
  }

  return Object.values(layerMap).map((l) => ({
    ...l,
    description: `${l.name} subjects spanning Semester ${l.semesterMin} to ${l.semesterMax}`,
    semesterRange: { from: l.semesterMin, to: l.semesterMax },
  })).sort((a, b) => a.layerNumber - b.layerNumber);
};

/**
 * Main graph builder — uses subjects as source of truth, AI data as enhancement
 */
const buildGraph = async (subjects, graduateProfile) => {
  // Build nodes
  let nodes = subjects.map((s) => {
    const layer = assignLayer(s);
    return {
      id: s._id.toString(),
      label: s.name,
      type: DOMAIN_TYPE_MAP[s.domain] || 'core',
      domain: s.domain,
      semester: s.semester,
      layer,
      subjectId: s._id,
      position: { x: 0, y: 0 },
      metadata: {
        credits: s.credits || 0,
        industryDemand: s.industryDemand || 0,
        complexity: Math.min(5, Math.ceil(s.semester / 2)),
      },
    };
  });

  nodes = computePositions(nodes);

  // Build edges
  const explicitEdges = buildExplicitEdges(subjects);
  const explicitEdgeIds = explicitEdges.map((e) => e.id);
  const implicitEdges = inferImplicitEdges(subjects, explicitEdgeIds);
  const edges = [...explicitEdges, ...implicitEdges];

  // Deduplicate edges
  const uniqueEdges = edges.filter((e, idx, self) =>
    idx === self.findIndex((x) => x.source === e.source && x.target === e.target)
  );

  const layers = buildLayers(nodes);

  const avgConnectivity = nodes.length > 0
    ? Math.round((uniqueEdges.length / nodes.length) * 10) / 10
    : 0;

  const explicitCount = explicitEdges.length;
  const prerequisiteCoverage = subjects.length > 0
    ? Math.round((subjects.filter((s) => (s.prerequisites || []).length > 0).length / subjects.length) * 100)
    : 0;

  return {
    name: `${graduateProfile?.graduateTitle || 'Program'} Knowledge Graph`,
    nodes,
    edges: uniqueEdges,
    layers,
    metrics: {
      totalNodes: nodes.length,
      totalEdges: uniqueEdges.length,
      averageConnectivity: avgConnectivity,
      prerequisiteCoverage,
      layerCount: layers.length,
    },
    version: '1.0',
  };
};

/**
 * BFS-based learning path finder from graph
 */
const findLearningPath = (graph, targetSubjectId) => {
  if (!targetSubjectId) {
    return { path: [], message: 'No target subject specified.' };
  }

  const targetNode = graph.nodes.find(
    (n) => n.id === targetSubjectId || n.subjectId?.toString() === targetSubjectId
  );
  if (!targetNode) return { path: [], message: 'Target subject not found in graph.' };

  // Build reverse adjacency (target ← sources)
  const reverseAdj = {};
  for (const edge of graph.edges) {
    if (edge.type === 'prerequisite' || edge.type === 'recommended') {
      if (!reverseAdj[edge.target]) reverseAdj[edge.target] = [];
      reverseAdj[edge.target].push(edge.source);
    }
  }

  // BFS backwards from target to find all prerequisites
  const visited = new Set();
  const queue = [targetSubjectId];
  const pathNodeIds = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    pathNodeIds.push(current);
    for (const parent of reverseAdj[current] || []) {
      if (!visited.has(parent)) queue.push(parent);
    }
  }

  // Map to nodes, sorted by layer/semester
  const pathNodes = pathNodeIds
    .map((id) => graph.nodes.find((n) => n.id === id || n.subjectId?.toString() === id))
    .filter(Boolean)
    .sort((a, b) => (a.layer - b.layer) || (a.semester - b.semester));

  return {
    target: targetNode,
    path: pathNodes,
    totalSteps: pathNodes.length,
    estimatedSemesters: pathNodes.length > 0
      ? Math.max(...pathNodes.map((n) => n.semester)) - Math.min(...pathNodes.map((n) => n.semester)) + 1
      : 0,
  };
};

/**
 * Find all subjects that depend on a given subject (forward traversal)
 */
const findDependents = (graph, sourceSubjectId) => {
  const adj = {};
  for (const edge of graph.edges) {
    if (!adj[edge.source]) adj[edge.source] = [];
    adj[edge.source].push(edge.target);
  }

  const visited = new Set();
  const queue = [sourceSubjectId];
  const dependentIds = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    if (current !== sourceSubjectId) dependentIds.push(current);
    for (const child of adj[current] || []) {
      if (!visited.has(child)) queue.push(child);
    }
  }

  return dependentIds
    .map((id) => graph.nodes.find((n) => n.id === id))
    .filter(Boolean);
};

/**
 * Calculate centrality (importance) of each node
 */
const calculateCentrality = (graph) => {
  const inDegree = {};
  const outDegree = {};

  for (const node of graph.nodes) {
    inDegree[node.id] = 0;
    outDegree[node.id] = 0;
  }

  for (const edge of graph.edges) {
    outDegree[edge.source] = (outDegree[edge.source] || 0) + 1;
    inDegree[edge.target] = (inDegree[edge.target] || 0) + 1;
  }

  return graph.nodes.map((node) => ({
    nodeId: node.id,
    label: node.label,
    semester: node.semester,
    inDegree: inDegree[node.id] || 0,
    outDegree: outDegree[node.id] || 0,
    totalDegree: (inDegree[node.id] || 0) + (outDegree[node.id] || 0),
    removalImpact: outDegree[node.id] > 3 ? 'critical' : outDegree[node.id] > 1 ? 'high' : 'medium',
  })).sort((a, b) => b.outDegree - a.outDegree);
};

module.exports = {
  buildGraph,
  findLearningPath,
  findDependents,
  calculateCentrality,
  buildLayers,
  computePositions,
};
