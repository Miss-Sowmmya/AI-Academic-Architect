const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const aiRateLimit = require('../middleware/aiRateLimit');
const {
  createGapAnalysis, getGapAnalyses, getGapAnalysis, updateGapAnalysis,
  deleteGapAnalysis, getByProgram, generateAIGapAnalysis, applyRecommendation,
} = require('../controllers/gapAnalysisController');

router.use(protect);

router.get('/by-program/:programId', getByProgram);
router.post('/generate', aiRateLimit,
  [body('programId').notEmpty()],
  validate,
  generateAIGapAnalysis
);

router.route('/')
  .get(getGapAnalyses)
  .post([body('programId').notEmpty()], validate, createGapAnalysis);

router.route('/:id')
  .get(getGapAnalysis)
  .put(updateGapAnalysis)
  .delete(deleteGapAnalysis);

router.post('/:id/apply-recommendation',
  [body('recommendationIndex').isInt({ min: 0 })],
  validate,
  applyRecommendation
);

module.exports = router;
