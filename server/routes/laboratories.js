const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createLaboratory, getLaboratories, getLaboratory, updateLaboratory,
  updateEquipment, getAvailableLabs, deleteLaboratory,
} = require('../controllers/laboratoryController');

router.use(protect);

router.get('/available', getAvailableLabs);

router.route('/')
  .get(getLaboratories)
  .post(
    [
      body('name').trim().notEmpty().withMessage('Lab name is required'),
      body('departmentId').notEmpty().withMessage('Department is required'),
      body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
      body('type').notEmpty().withMessage('Lab type is required'),
    ],
    validate,
    createLaboratory
  );

router.route('/:id')
  .get(getLaboratory)
  .put(updateLaboratory)
  .delete(deleteLaboratory);

router.put('/:id/equipment',
  [body('equipment').isArray().withMessage('Equipment array is required')],
  validate,
  updateEquipment
);

module.exports = router;
