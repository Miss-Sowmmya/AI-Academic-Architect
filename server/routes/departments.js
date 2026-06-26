const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createDepartment, getDepartments, getDepartment, updateDepartment,
  syncCounts, addProgram, addFaculty, getAnalytics, deleteDepartment,
} = require('../controllers/departmentController');

router.use(protect);

router.route('/')
  .get(getDepartments)
  .post(
    [
      body('name').trim().notEmpty().withMessage('Department name is required'),
      body('shortName').trim().notEmpty().withMessage('Short name is required'),
      body('institution').trim().notEmpty().withMessage('Institution is required'),
    ],
    validate,
    createDepartment
  );

router.route('/:id')
  .get(getDepartment)
  .put(updateDepartment)
  .delete(deleteDepartment);

router.post('/:id/sync', syncCounts);
router.post('/:id/programs', [body('programId').notEmpty()], validate, addProgram);
router.post('/:id/faculty', [body('facultyId').notEmpty()], validate, addFaculty);
router.get('/:id/analytics', getAnalytics);

module.exports = router;
