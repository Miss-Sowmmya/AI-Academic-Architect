const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const aiRateLimit = require('../middleware/aiRateLimit');
const {
  createSyllabus, getSyllabi, getSyllabus, updateSyllabus, deleteSyllabus,
  getSyllabusBySubject, updateStatus, generateAISyllabus,
} = require('../controllers/syllabusController');

router.use(protect);

router.get('/by-subject/:subjectId', getSyllabusBySubject);
router.post('/generate', aiRateLimit,
  [body('subjectId').notEmpty(), body('programId').notEmpty()],
  validate,
  generateAISyllabus
);

router.route('/')
  .get(getSyllabi)
  .post(
    [
      body('subjectId').notEmpty().withMessage('Subject ID is required'),
      body('programId').notEmpty().withMessage('Program ID is required'),
    ],
    validate,
    createSyllabus
  );

router.route('/:id')
  .get(getSyllabus)
  .put(updateSyllabus)
  .delete(deleteSyllabus);

router.patch('/:id/status',
  [body('status').isIn(['draft', 'reviewed', 'approved', 'published'])],
  validate,
  updateStatus
);

module.exports = router;
