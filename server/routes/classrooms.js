const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createClassroom, getClassrooms, getClassroom, updateClassroom,
  getAvailableClassrooms, deleteClassroom,
} = require('../controllers/classroomController');

router.use(protect);

router.get('/available', getAvailableClassrooms);

router.route('/')
  .get(getClassrooms)
  .post(
    [
      body('roomNumber').trim().notEmpty().withMessage('Room number is required'),
      body('departmentId').notEmpty().withMessage('Department is required'),
      body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
      body('type').optional().isIn(['lecture_hall', 'seminar_hall', 'tutorial_room', 'conference_room', 'smart_classroom']),
    ],
    validate,
    createClassroom
  );

router.route('/:id')
  .get(getClassroom)
  .put(updateClassroom)
  .delete(deleteClassroom);

module.exports = router;
