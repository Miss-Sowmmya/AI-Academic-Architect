const mongoose = require('mongoose');

const nodeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['foundation', 'core', 'applied', 'specialization', 'advanced', 'capstone'],
      default: 'core',
    },
    domain: { type: String, trim: true },
    semester: { type: Number, min: 1, max: 12 },
    layer: { type: Number, min: 1, max: 10 },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    position: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
    metadata: {
      credits: { type: Number },
      industryDemand: { type: Number },
      complexity: { type: Number, min: 1, max: 5 },
    },
  },
  { _id: false }
);

const edgeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    source: { type: String, required: true },
    target: { type: String, required: true },
    type: {
      type: String,
      enum: ['prerequisite', 'corequisite', 'recommended', 'extends'],
      default: 'prerequisite',
    },
    weight: { type: Number, default: 1, min: 0, max: 1 },
    label: { type: String, trim: true },
  },
  { _id: false }
);

const knowledgeGraphSchema = new mongoose.Schema(
  {
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Program',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      default: 'Knowledge Graph',
      trim: true,
    },
    nodes: [nodeSchema],
    edges: [edgeSchema],
    layers: [
      {
        layerNumber: { type: Number },
        name: { type: String, trim: true },
        description: { type: String, trim: true },
        nodeCount: { type: Number },
        semesterRange: {
          from: { type: Number },
          to: { type: Number },
        },
      },
    ],
    metrics: {
      totalNodes: { type: Number, default: 0 },
      totalEdges: { type: Number, default: 0 },
      averageConnectivity: { type: Number, default: 0 },
      prerequisiteCoverage: { type: Number, default: 0 },
      layerCount: { type: Number, default: 0 },
    },
    aiGenerated: { type: Boolean, default: false },
    version: { type: String, default: '1.0' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

knowledgeGraphSchema.index({ programId: 1 });

module.exports = mongoose.model('KnowledgeGraph', knowledgeGraphSchema);
