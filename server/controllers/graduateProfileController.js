const GraduateProfile = require('../models/GraduateProfile');
const Program = require('../models/Program');

const createProfile = async (req, res) => {
  const existing = await GraduateProfile.findOne({ programId: req.body.programId });
  if (existing) {
    return res.status(400).json({ success: false, message: 'A graduate profile already exists for this program. Update the existing one.' });
  }
  const profile = await GraduateProfile.create({ ...req.body, createdBy: req.user.id });
  await Program.findByIdAndUpdate(req.body.programId, { graduateProfile: profile._id });
  res.status(201).json({ success: true, message: 'Graduate profile created.', data: { profile } });
};

const getProfiles = async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const query = { createdBy: req.user.id };
  if (status) query.status = status;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await GraduateProfile.countDocuments(query);
  const profiles = await GraduateProfile.find(query)
    .populate('programId', 'name degree institution')
    .sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
  res.json({ success: true, data: { profiles, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } } });
};

const getProfile = async (req, res) => {
  const profile = await GraduateProfile.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('programId', 'name degree institution duration');
  if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });
  res.json({ success: true, data: { profile } });
};

const updateProfile = async (req, res) => {
  const profile = await GraduateProfile.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });
  res.json({ success: true, message: 'Profile updated.', data: { profile } });
};

const deleteProfile = async (req, res) => {
  const profile = await GraduateProfile.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });
  res.json({ success: true, message: 'Profile deleted.' });
};

const getProfileByProgram = async (req, res) => {
  const profile = await GraduateProfile.findOne({ programId: req.params.programId, createdBy: req.user.id })
    .populate('programId', 'name degree institution');
  if (!profile) return res.status(404).json({ success: false, message: 'No profile found for this program.' });
  res.json({ success: true, data: { profile } });
};

module.exports = { createProfile, getProfiles, getProfile, updateProfile, deleteProfile, getProfileByProgram };
