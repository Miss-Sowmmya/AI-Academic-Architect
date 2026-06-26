const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const {
  detectTimetableConflicts, detectWorkload, detectPrerequisites, resolveConflict,
} = require('../controllers/conflictController');

router.use(protect);

router.post('/detect/:timetableId', detectTimetableConflicts);
router.get('/workload', detectWorkload);
router.get('/prerequisites/:programId', detectPrerequisites);
router.patch('/:timetableId/resolve/:conflictIndex',
  [body('resolution').optional().trim()],
  validate,
  resolveConflict
);

module.exports = router;
