import React, { useState, useEffect } from 'react';
import { graphService, programService } from '../services';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import KnowledgeGraphViewer from '../components/graph/KnowledgeGraphViewer';
import StatCard from '../components/common/StatCard';
import ToastContainer, { toast } from '../components/common/Toast';

const KnowledgeGraphPage = () => {
  const { activeProgram, selectProgram } = useTheme();
  const [programs, setPrograms] = useState([]);
  const [selectedId, setSelectedId] = useState(activeProgram?._id || '');
  const [graph, setGraph] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [filterLayer, setFilterLayer] = useState('all');

  useEffect(() => {
    programService.getAll({ limit: 50 }).then(r => {
      const progs = r.data.data.programs || [];
      setPrograms(progs);
      if (!selectedId && progs.length > 0) setSelectedId(progs[0]._id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    graphService.getByProgram(selectedId)
      .then(r => setGraph(r.data.data.graph))
      .catch(() => setGraph(null))
      .finally(() => setLoading(false));
  }, [selectedId]);

  const generate = async () => {
    if (!selectedId) return;
    setGenerating(true);
    try {
      const res = await graphService.generate({ programId: selectedId, graduateProfileId: '' });
      setGraph(res.data.data.graph);
      toast.success('Knowledge graph generated!');
    } catch { toast.error('Graph generation failed. Run the AI pipeline first to create subjects.'); }
    finally { setGenerating(false); }
  };

  const handleProgramChange = (e) => {
    const id = e.target.value;
    setSelectedId(id);
    setGraph(null);
    const prog = programs.find(p => p._id === id);
    if (prog) selectProgram(prog);
  };

  const filteredGraph = React.useMemo(() => {
    if (!graph || filterLayer === 'all') return graph;
    return {
      ...graph,
      nodes: graph.nodes.filter(n => n.layer === parseInt(filterLayer)),
      edges: graph.edges.filter(e => {
        const srcNode = graph.nodes.find(n => n.id === e.source);
        const tgtNode = graph.nodes.find(n => n.id === e.target);
        return srcNode?.layer === parseInt(filterLayer) || tgtNode?.layer === parseInt(filterLayer);
      }),
    };
  }, [graph, filterLayer]);

  const layers = graph ? [...new Set(graph.nodes.map(n => n.layer))].sort((a, b) => a - b) : [];
  const typeColors = { foundation: '#1F2937', core: '#6366F1', applied: '#14B8A6', specialization: '#F59E0B', advanced: '#3B82F6', capstone: '#10B981' };

  return (
    <>
      <ToastContainer />
      <PageHeader
        title="Knowledge Graph"
        subtitle="Interactive subject dependency map across knowledge layers"
        actions={
          <div className="d-flex gap-2">
            <select className="form-input-clean" style={{ width: 260 }} value={selectedId} onChange={handleProgramChange}>
              <option value="">Select program…</option>
              {programs.map(p => <option key={p._id} value={p._id}>{p.degree} {p.name}</option>)}
            </select>
            <button className="btn-primary-custom btn-sm-custom" onClick={generate} disabled={generating || !selectedId}>
              {generating ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <i className="bi bi-diagram-3" />}
              {graph ? 'Regenerate' : 'Generate Graph'}
            </button>
          </div>
        }
      />

      {/* Metrics */}
      {graph && (
        <div className="row g-3 mb-3">
          <div className="col-6 col-md-3"><StatCard label="Knowledge Nodes" value={graph.metrics?.totalNodes || 0} delta={`${layers.length} layers`} icon="bi-circle" /></div>
          <div className="col-6 col-md-3"><StatCard label="Dependency Edges" value={graph.metrics?.totalEdges || 0} delta="Subject connections" icon="bi-arrow-right" /></div>
          <div className="col-6 col-md-3"><StatCard label="Avg Connectivity" value={graph.metrics?.averageConnectivity || 0} delta="Edges per node" icon="bi-share" /></div>
          <div className="col-6 col-md-3"><StatCard label="Prerequisite Coverage" value={graph.metrics?.prerequisiteCoverage || 0} suffix="%" icon="bi-check-all" color="#10B981" /></div>
        </div>
      )}

      <div className="row g-3">
        {/* Graph */}
        <div className="col-lg-9">
          <div className="card p-3" style={{ borderRadius: 10 }}>
            {graph && (
              <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>
                  {graph.name || 'Knowledge Graph'}
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <button className={`chip ${filterLayer === 'all' ? 'selected' : ''}`} onClick={() => setFilterLayer('all')}>All Layers</button>
                  {layers.map(l => (
                    <button key={l} className={`chip ${filterLayer === l ? 'selected' : ''}`} onClick={() => setFilterLayer(l)}>Layer {l}</button>
                  ))}
                </div>
              </div>
            )}

            {loading && <LoadingSpinner fullPage text="Loading graph…" />}
            {!loading && !graph && !selectedId && <EmptyState icon="bi-diagram-3" title="Select a program" subtitle="Choose a program to view its knowledge graph." />}
            {!loading && selectedId && !graph && (
              <EmptyState
                icon="bi-diagram-3"
                title="No knowledge graph found"
                subtitle="Generate a knowledge graph from your curriculum subjects."
                action={
                  <button className="btn-primary-custom btn-sm-custom" onClick={generate} disabled={generating}>
                    <i className="bi bi-diagram-3" />Generate Graph
                  </button>
                }
              />
            )}
            {!loading && filteredGraph && <KnowledgeGraphViewer graphData={filteredGraph} height={480} />}
          </div>
        </div>

        {/* Legend + layer info */}
        <div className="col-lg-3">
          <div className="card p-3 mb-3" style={{ borderRadius: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Node Types</div>
            {Object.entries(typeColors).map(([type, color]) => (
              <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: 3, background: color, flexShrink: 0 }} />
                <span style={{ fontSize: 12.5, color: '#374151', textTransform: 'capitalize' }}>{type}</span>
              </div>
            ))}
          </div>

          {graph && graph.layers && (
            <div className="card p-3" style={{ borderRadius: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Layer Breakdown</div>
              {graph.layers.map(layer => (
                <div key={layer.layerNumber} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 500, color: '#374151' }}>Layer {layer.layerNumber} — {layer.name}</span>
                    <span style={{ fontSize: 11, color: '#9CA3AF' }}>{layer.nodeCount}</span>
                  </div>
                  <div className="progress-thin">
                    <div className="fill" style={{ width: `${(layer.nodeCount / (graph.metrics?.totalNodes || 1)) * 100}%`, background: '#6366F1' }} />
                  </div>
                  <div style={{ fontSize: 10.5, color: '#9CA3AF', marginTop: 3 }}>Sem {layer.semesterRange?.from}–{layer.semesterRange?.to}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default KnowledgeGraphPage;
