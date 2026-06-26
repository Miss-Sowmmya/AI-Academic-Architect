const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createProgram, getPrograms, getProgram, updateProgram, deleteProgram, updateProgramStatus,
} = require('../controllers/programController');

router.use(protect);

router.route('/')
  .get(getPrograms)
  .post(
    [
      body('name').trim().notEmpty().withMessage('Program name is required'),
      body('degree').notEmpty().withMessage('Degree is required')
        .isIn(['B.Tech', 'M.Tech', 'BCA', 'MCA', 'B.Sc', 'M.Sc', 'MBA', 'PhD', 'Diploma', 'Certificate']),
      body('institution').trim().notEmpty().withMessage('Institution is required'),
      body('duration.years').isInt({ min: 1, max: 6 }).withMessage('Duration years must be 1-6'),
      body('duration.semesters').isInt({ min: 2, max: 12 }).withMessage('Semesters must be 2-12'),
    ],
    validate,
    createProgram
  );

router.route('/:id')
  .get(getProgram)
  .put(updateProgram)
  .delete(deleteProgram);

router.patch('/:id/status',
  [body('status').isIn(['draft', 'active', 'archived', 'under_review'])],
  validate,
  updateProgramStatus
);

module.exports = router;
