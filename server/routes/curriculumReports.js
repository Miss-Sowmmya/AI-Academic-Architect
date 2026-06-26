const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const aiRateLimit = require('../middleware/aiRateLimit');
const {
  createReport, getReports, getReport, updateReport, deleteReport,
  getByProgram, generateFullReport, approveReport, getReportSummary,
} = require('../controllers/curriculumReportController');

router.use(protect);

router.get('/by-program/:programId', getByProgram);
router.post('/generate', aiRateLimit,
  [body('programId').notEmpty()],
  validate,
  generateFullReport
);

router.route('/')
  .get(getReports)
  .post([body('programId').notEmpty()], validate, createReport);

router.route('/:id')
  .get(getReport)
  .put(updateReport)
  .delete(deleteReport);

router.patch('/:id/approve', approveReport);
router.get('/:id/summary', getReportSummary);

module.exports = router;
