const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const aiRateLimit = require('../middleware/aiRateLimit');
const {
  analyzeGoal, generateCurriculum, generateSyllabus, generateKnowledgeGraph,
  analyzeGaps, generateTimetable, getRecommendations, chat, runFullPipeline,
} = require('../controllers/aiController');

router.use(protect, aiRateLimit);

router.post('/analyze-goal',
  [body('goal').trim().notEmpty().withMessage('Graduate goal is required')],
  validate, analyzeGoal
);

router.post('/generate-curriculum',
  [body('programId').notEmpty(), body('graduateProfileId').notEmpty()],
  validate, generateCurriculum
);

router.post('/generate-syllabus',
  [body('subjectId').notEmpty(), body('programId').notEmpty()],
  validate, generateSyllabus
);

router.post('/generate-knowledge-graph',
  [body('programId').notEmpty(), body('subjects').isArray({ min: 1 })],
  validate, generateKnowledgeGraph
);

router.post('/analyze-gaps',
  [body('programId').notEmpty()],
  validate, analyzeGaps
);

router.post('/generate-timetable',
  [body('programId').notEmpty(), body('semester').isInt({ min: 1, max: 12 })],
  validate, generateTimetable
);

router.post('/recommendations',
  [body('programId').notEmpty()],
  validate, getRecommendations
);

router.post('/chat',
  [body('message').trim().notEmpty().withMessage('Message is required'),
   body('context').optional().isObject()],
  validate, chat
);

router.post('/pipeline',
  [
    body('goal').trim().notEmpty().withMessage('Graduate goal is required'),
    body('programId').notEmpty().withMessage('Program ID is required'),
  ],
  validate, runFullPipeline
);

module.exports = router;
