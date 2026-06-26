const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createStudent, bulkImport, getStudents, getStudent, updateStudent,
  updateAcademicRecords, updateSkills, getSkillGaps, getLearningProgress,
  getSectionSummary, deleteStudent,
} = require('../controllers/studentController');

router.use(protect);

router.get('/section-summary', getSectionSummary);

router.route('/')
  .get(getStudents)
  .post(
    [
      body('name').trim().notEmpty().withMessage('Name is required'),
      body('registerNumber').trim().notEmpty().withMessage('Register number is required'),
      body('departmentId').notEmpty().withMessage('Department is required'),
      body('programId').notEmpty().withMessage('Program is required'),
      body('batchYear').isInt({ min: 2000, max: 2100 }).withMessage('Valid batch year is required'),
      body('currentSemester').isInt({ min: 1, max: 12 }).withMessage('Valid semester is required'),
    ],
    validate,
    createStudent
  );

router.post('/bulk',
  [
    body('students').isArray({ min: 1 }).withMessage('Students array is required'),
    body('departmentId').notEmpty().withMessage('Department is required'),
    body('programId').notEmpty().withMessage('Program is required'),
  ],
  validate,
  bulkImport
);

router.route('/:id')
  .get(getStudent)
  .put(updateStudent)
  .delete(deleteStudent);

router.put('/:id/academic-records',
  [body('records').isArray({ min: 1 }).withMessage('Records array is required')],
  validate,
  updateAcademicRecords
);

router.put('/:id/skills',
  [body('skills').isArray().withMessage('Skills array is required')],
  validate,
  updateSkills
);

router.get('/:id/skill-gaps', getSkillGaps);
router.get('/:id/progress', getLearningProgress);

module.exports = router;
