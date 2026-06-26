const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createFaculty, getFaculty, getFacultyMember, updateFaculty, assignSubject,
  unassignSubject, updateAvailability, getAvailableForSlot, getWorkloadAnalytics,
  getByDomain, deleteFaculty,
} = require('../controllers/facultyController');

router.use(protect);

router.get('/available-for-slot', getAvailableForSlot);
router.get('/workload-analytics', getWorkloadAnalytics);
router.get('/by-domain', getByDomain);

router.route('/')
  .get(getFaculty)
  .post(
    [
      body('name').trim().notEmpty().withMessage('Name is required'),
      body('employeeId').trim().notEmpty().withMessage('Employee ID is required'),
      body('email').isEmail().withMessage('Valid email is required'),
      body('departmentId').notEmpty().withMessage('Department is required'),
      body('designation').notEmpty().withMessage('Designation is required')
        .isIn(['Professor', 'Associate Professor', 'Assistant Professor', 'Senior Lecturer',
               'Lecturer', 'Visiting Faculty', 'Adjunct Faculty', 'Industry Expert', 'Research Scholar']),
      body('department').trim().notEmpty().withMessage('Department name is required'),
    ],
    validate,
    createFaculty
  );

router.route('/:id')
  .get(getFacultyMember)
  .put(updateFaculty)
  .delete(deleteFaculty);

router.post('/:id/assign-subject',
  [
    body('subjectId').notEmpty().withMessage('Subject ID is required'),
    body('subjectName').trim().notEmpty().withMessage('Subject name is required'),
    body('hoursPerWeek').isInt({ min: 1, max: 20 }).withMessage('Hours per week must be 1-20'),
    body('type').isIn(['theory', 'practical', 'tutorial']).withMessage('Valid type required'),
  ],
  validate,
  assignSubject
);

router.delete('/:id/subjects/:subjectId', unassignSubject);

router.put('/:id/availability',
  [body('availability').isArray().withMessage('Availability array is required')],
  validate,
  updateAvailability
);

module.exports = router;
