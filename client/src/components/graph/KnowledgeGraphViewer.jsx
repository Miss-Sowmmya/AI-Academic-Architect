import React, { useCallback, useMemo } from 'react';
import ReactFlow, { Background, Controls, MiniMap, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';

const TYPE_COLORS = {
  foundation:     { bg: '#1F2937', text: '#fff',    border: '#111827' },
  core:           { bg: '#EDE9FE', text: '#4C1D95', border: '#C4B5FD' },
  applied:        { bg: '#CCFBF1', text: '#134E4A', border: '#99F6E4' },
  specialization: { bg: '#FEF3C7', text: '#78350F', border: '#FDE68A' },
  advanced:       { bg: '#E0E7FF', text: '#312E81', border: '#C7D2FE' },
  capstone:       { bg: '#F0FDF4', text: '#14532D', border: '#86EFAC' },
};

const CustomNode = ({ data }) => {
  const colors = TYPE_COLORS[data.type] || TYPE_COLORS.core;
  return (
    <div style={{
      background: colors.bg, color: colors.text,
      border: `1.5px solid ${colors.border}`,
      borderRadius: 8, padding: '7px 13px',
      fontSize: 11, fontWeight: 500,
      fontFamily: 'Inter, system-ui, sans-serif',
      minWidth: 110, textAlign: 'center',
      boxShadow: '0 1px 4px rgba(0,0,0,.08)',
      cursor: 'pointer',
      transition: 'box-shadow .15s',
    }}>
      {data.label}
      {data.semester && (
        <div style={{ fontSize: 9.5, opacity: .7, marginTop: 2 }}>Sem {data.semester}</div>
      )}
    </div>
  );
};

const nodeTypes = { custom: CustomNode };

const KnowledgeGraphViewer = ({ graphData, height = 420 }) => {
  const rfNodes = useMemo(() => (graphData?.nodes || []).map(n => ({
    id: n.id,
    type: 'custom',
    position: n.position || { x: (n.layer || 1) * 180, y: (n.semester || 1) * 70 },
    data: { label: n.label, type: n.type, semester: n.semester, domain: n.domain },
  })), [graphData]);

  const rfEdges = useMemo(() => (graphData?.edges || []).map(e => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'smoothstep',
    animated: e.type === 'prerequisite',
    style: { stroke: e.type === 'prerequisite' ? '#6366F1' : '#D1D5DB', strokeWidth: e.type === 'prerequisite' ? 2 : 1 },
    markerEnd: { type: 'arrowclosed', color: e.type === 'prerequisite' ? '#6366F1' : '#D1D5DB', width: 12, height: 12 },
    label: e.label,
    labelStyle: { fontSize: 9, fill: '#9CA3AF' },
  })), [graphData]);

  const [nodes, , onNodesChange] = useNodesState(rfNodes);
  const [edges, , onEdgesChange] = useEdgesState(rfEdges);

  if (!graphData || !graphData.nodes?.length) {
    return (
      <div style={{ height, background: '#FAFAF9', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #E5E7EB' }}>
        <div className="text-center">
          <i className="bi bi-diagram-3 d-block mb-2" style={{ fontSize: 32, color: '#D1D5DB' }} />
          <p style={{ fontSize: 13, color: '#9CA3AF' }}>No knowledge graph data available.<br />Generate one from the AI Pipeline.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height, borderRadius: 10, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={2}
        attributionPosition="bottom-left"
      >
        <Background color="#E5E7EB" gap={20} size={1} />
        <Controls style={{ boxShadow: '0 1px 4px rgba(0,0,0,.1)' }} />
        <MiniMap
          nodeColor={n => TYPE_COLORS[n.data?.type]?.bg || '#E5E7EB'}
          style={{ borderRadius: 8, border: '1px solid #E5E7EB' }}
        />
      </ReactFlow>
    </div>
  );
};

export default KnowledgeGraphViewer;
