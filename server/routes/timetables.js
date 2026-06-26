const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createTimetable, getTimetables, getTimetable, updateTimetable, deleteTimetable,
  getTimetableByProgram, generateOptimizedTimetable, validateTimetable,
  updateSlot, publishTimetable, exportTimetable,
} = require('../controllers/timetableController');

router.use(protect);

router.get('/by-program/:programId', getTimetableByProgram);

router.post('/generate',
  [
    body('programId').notEmpty().withMessage('Program ID is required'),
    body('semester').isInt({ min: 1, max: 12 }).withMessage('Valid semester required'),
  ],
  validate,
  generateOptimizedTimetable
);

router.route('/')
  .get(getTimetables)
  .post(
    [
      body('programId').notEmpty().withMessage('Program ID is required'),
      body('semester').isInt({ min: 1, max: 12 }).withMessage('Valid semester is required'),
    ],
    validate,
    createTimetable
  );

router.route('/:id')
  .get(getTimetable)
  .put(updateTimetable)
  .delete(deleteTimetable);

router.get('/:id/validate', validateTimetable);
router.put('/:id/slots', [body('slot').notEmpty()], validate, updateSlot);
router.patch('/:id/publish', publishTimetable);
router.get('/:id/export', exportTimetable);

module.exports = router;
