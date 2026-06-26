const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const aiRateLimit = require('../middleware/aiRateLimit');
const {
  createProfile, getProfiles, getProfile, updateProfile,
  deleteProfile, getProfileByProgram,
} = require('../controllers/graduateProfileController');

router.use(protect);

router.get('/by-program/:programId', getProfileByProgram);

router.route('/')
  .get(getProfiles)
  .post(
    aiRateLimit,
    [
      body('programId').notEmpty().withMessage('Program ID is required'),
      body('graduateTitle').trim().notEmpty().withMessage('Graduate title is required'),
      body('visionStatement').trim().notEmpty().withMessage('Vision statement is required')
        .isLength({ min: 20 }).withMessage('Vision statement must be at least 20 characters'),
    ],
    validate,
    createProfile
  );

router.route('/:id')
  .get(getProfile)
  .put(updateProfile)
  .delete(deleteProfile);

module.exports = router;
