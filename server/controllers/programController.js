const Program = require('../models/Program');

// @desc    Create program
// @route   POST /api/programs
// @access  Private
const createProgram = async (req, res) => {
  const program = await Program.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Program created.', data: { program } });
};

// @desc    Get all programs for user
// @route   GET /api/programs
// @access  Private
const getPrograms = async (req, res) => {
  const { status, degree, page = 1, limit = 10 } = req.query;
  const query = { createdBy: req.user.id };
  if (status) query.status = status;
  if (degree) query.degree = degree;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Program.countDocuments(query);
  const programs = await Program.find(query)
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  res.json({
    success: true,
    data: { programs, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } },
  });
};

// @desc    Get single program
// @route   GET /api/programs/:id
// @access  Private
const getProgram = async (req, res) => {
  const program = await Program.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('graduateProfile')
    .populate('curriculumReport');

  if (!program) {
    return res.status(404).json({ success: false, message: 'Program not found.' });
  }

  res.json({ success: true, data: { program } });
};

// @desc    Update program
// @route   PUT /api/programs/:id
// @access  Private
const updateProgram = async (req, res) => {
  const program = await Program.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!program) {
    return res.status(404).json({ success: false, message: 'Program not found.' });
  }

  res.json({ success: true, message: 'Program updated.', data: { program } });
};

// @desc    Delete program
// @route   DELETE /api/programs/:id
// @access  Private
const deleteProgram = async (req, res) => {
  const program = await Program.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });

  if (!program) {
    return res.status(404).json({ success: false, message: 'Program not found.' });
  }

  res.json({ success: true, message: 'Program deleted.' });
};

// @desc    Update program status
// @route   PATCH /api/programs/:id/status
// @access  Private
const updateProgramStatus = async (req, res) => {
  const { status } = req.body;
  const program = await Program.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { status },
    { new: true }
  );

  if (!program) {
    return res.status(404).json({ success: false, message: 'Program not found.' });
  }

  res.json({ success: true, message: 'Program status updated.', data: { program } });
};

module.exports = { createProgram, getPrograms, getProgram, updateProgram, deleteProgram, updateProgramStatus };
