require('dotenv').config();
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

// ─── Route Imports ────────────────────────────────────────────────────────────
const authRoutes            = require('./routes/auth');
const programRoutes         = require('./routes/programs');
const graduateProfileRoutes = require('./routes/graduateProfiles');
const subjectRoutes         = require('./routes/subjects');
const syllabusRoutes        = require('./routes/syllabi');
const knowledgeGraphRoutes  = require('./routes/knowledgeGraphs');
const timetableRoutes       = require('./routes/timetables');
const gapAnalysisRoutes     = require('./routes/gapAnalysis');
const curriculumReportRoutes= require('./routes/curriculumReports');
const aiRoutes              = require('./routes/ai');
const studentRoutes         = require('./routes/students');
const facultyRoutes         = require('./routes/faculty');
const departmentRoutes      = require('./routes/departments');
const classroomRoutes       = require('./routes/classrooms');
const laboratoryRoutes      = require('./routes/laboratories');
const analyticsRoutes       = require('./routes/analytics');
const conflictRoutes        = require('./routes/conflicts');

const app = express();

// ─── Database ─────────────────────────────────────────────────────────────────
connectDB();

// ─── Security ─────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', globalLimiter);

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Logger ───────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'AI Academic Architect API is operational',
    version: '1.0.0',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    services: {
      database: 'connected',
      ai: process.env.GEMINI_API_KEY ? 'configured' : 'not configured',
    },
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',              authRoutes);
app.use('/api/programs',          programRoutes);
app.use('/api/graduate-profiles', graduateProfileRoutes);
app.use('/api/subjects',          subjectRoutes);
app.use('/api/syllabi',           syllabusRoutes);
app.use('/api/knowledge-graphs',  knowledgeGraphRoutes);
app.use('/api/timetables',        timetableRoutes);
app.use('/api/gap-analysis',      gapAnalysisRoutes);
app.use('/api/curriculum-reports',curriculumReportRoutes);
app.use('/api/ai',                aiRoutes);
app.use('/api/students',          studentRoutes);
app.use('/api/faculty',           facultyRoutes);
app.use('/api/departments',       departmentRoutes);
app.use('/api/classrooms',        classroomRoutes);
app.use('/api/laboratories',      laboratoryRoutes);
app.use('/api/analytics',         analyticsRoutes);
app.use('/api/conflicts',         conflictRoutes);

// ─── API Route Index ──────────────────────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'AI Academic Architect API',
    version: '1.0.0',
    endpoints: {
      auth:             '/api/auth',
      programs:         '/api/programs',
      graduateProfiles: '/api/graduate-profiles',
      subjects:         '/api/subjects',
      syllabi:          '/api/syllabi',
      knowledgeGraphs:  '/api/knowledge-graphs',
      timetables:       '/api/timetables',
      gapAnalysis:      '/api/gap-analysis',
      curriculumReports:'/api/curriculum-reports',
      ai:               '/api/ai',
      students:         '/api/students',
      faculty:          '/api/faculty',
      departments:      '/api/departments',
      classrooms:       '/api/classrooms',
      laboratories:     '/api/laboratories',
      analytics:        '/api/analytics',
      conflicts:        '/api/conflicts',
      health:           '/api/health',
    },
  });
});

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Server ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`\n🎓 AI Academic Architect Server`);
  console.log(`   Environment : ${process.env.NODE_ENV}`);
  console.log(`   Port        : ${PORT}`);
  console.log(`   API Base    : http://localhost:${PORT}/api`);
  console.log(`   Health      : http://localhost:${PORT}/api/health\n`);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err.message);
  server.close(() => process.exit(1));
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Closing server gracefully.');
  server.close(() => process.exit(0));
});

module.exports = app;
