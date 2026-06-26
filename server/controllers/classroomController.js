const Classroom = require('../models/Classroom');

const createClassroom = async (req, res) => {
  const classroom = await Classroom.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Classroom created.', data: { classroom } });
};

const getClassrooms = async (req, res) => {
  const { departmentId, type, status, page = 1, limit = 20 } = req.query;
  const query = { createdBy: req.user.id };
  if (departmentId) query.departmentId = departmentId;
  if (type) query.type = type;
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Classroom.countDocuments(query);
  const classrooms = await Classroom.find(query)
    .populate('departmentId', 'name shortName')
    .sort({ roomNumber: 1 })
    .skip(skip).limit(parseInt(limit));

  res.json({ success: true, data: { classrooms, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
};

const getClassroom = async (req, res) => {
  const classroom = await Classroom.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('departmentId', 'name shortName');
  if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found.' });
  res.json({ success: true, data: { classroom } });
};

const updateClassroom = async (req, res) => {
  const classroom = await Classroom.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found.' });
  res.json({ success: true, message: 'Classroom updated.', data: { classroom } });
};

const getAvailableClassrooms = async (req, res) => {
  const { departmentId, day, period, capacity } = req.query;
  const query = { createdBy: req.user.id, status: 'available', isActive: true };
  if (departmentId) query.departmentId = departmentId;
  if (capacity) query.capacity = { $gte: parseInt(capacity) };

  let classrooms = await Classroom.find(query).sort({ capacity: 1 });

  if (day && period) {
    classrooms = classrooms.filter((room) => {
      const occupied = (room.currentOccupancy || []).some(
        (o) => o.day === day && o.period === parseInt(period)
      );
      const blocked = (room.availability || []).some(
        (a) => a.day === day && a.period === parseInt(period) && !a.isAvailable
      );
      return !occupied && !blocked;
    });
  }

  res.json({ success: true, data: { classrooms } });
};

const deleteClassroom = async (req, res) => {
  const classroom = await Classroom.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!classroom) return res.status(404).json({ success: false, message: 'Classroom not found.' });
  res.json({ success: true, message: 'Classroom deleted.' });
};

module.exports = { createClassroom, getClassrooms, getClassroom, updateClassroom, getAvailableClassrooms, deleteClassroom };
