const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createSubject, getSubjects, getSubject, updateSubject, deleteSubject,
  bulkCreateSubjects, getSubjectsBySemester, assignFaculty, getSubjectDependencies,
} = require('../controllers/subjectController');

router.use(protect);

router.get('/by-semester', getSubjectsBySemester);
router.get('/:id/dependencies', getSubjectDependencies);

router.route('/')
  .get(getSubjects)
  .post(
    [
      body('name').trim().notEmpty().withMessage('Subject name is required'),
      body('programId').notEmpty().withMessage('Program ID is required'),
      body('semester').isInt({ min: 1, max: 12 }).withMessage('Valid semester is required'),
      body('credits').isInt({ min: 0, max: 10 }).withMessage('Credits must be 0-10'),
    ],
    validate,
    createSubject
  );

router.post('/bulk',
  [
    body('subjects').isArray({ min: 1 }).withMessage('Subjects array is required'),
    body('programId').notEmpty().withMessage('Program ID is required'),
  ],
  validate,
  bulkCreateSubjects
);

router.route('/:id')
  .get(getSubject)
  .put(updateSubject)
  .delete(deleteSubject);

router.patch('/:id/assign-faculty',
  [body('facultyId').notEmpty().withMessage('Faculty ID is required')],
  validate,
  assignFaculty
);

module.exports = router;
