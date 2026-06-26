const Laboratory = require('../models/Laboratory');

const createLaboratory = async (req, res) => {
  const lab = await Laboratory.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ success: true, message: 'Laboratory created.', data: { lab } });
};

const getLaboratories = async (req, res) => {
  const { departmentId, type, status, page = 1, limit = 20 } = req.query;
  const query = { createdBy: req.user.id };
  if (departmentId) query.departmentId = departmentId;
  if (type) query.type = type;
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Laboratory.countDocuments(query);
  const labs = await Laboratory.find(query)
    .populate('departmentId', 'name shortName')
    .populate('labInChargeId', 'name designation')
    .sort({ name: 1 })
    .skip(skip).limit(parseInt(limit));

  res.json({ success: true, data: { labs, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
};

const getLaboratory = async (req, res) => {
  const lab = await Laboratory.findOne({ _id: req.params.id, createdBy: req.user.id })
    .populate('departmentId', 'name shortName')
    .populate('labInChargeId', 'name designation email');
  if (!lab) return res.status(404).json({ success: false, message: 'Laboratory not found.' });
  res.json({ success: true, data: { lab } });
};

const updateLaboratory = async (req, res) => {
  const lab = await Laboratory.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!lab) return res.status(404).json({ success: false, message: 'Laboratory not found.' });
  res.json({ success: true, message: 'Laboratory updated.', data: { lab } });
};

const updateEquipment = async (req, res) => {
  const { equipment } = req.body;
  const lab = await Laboratory.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.user.id },
    { $set: { equipment } },
    { new: true }
  );
  if (!lab) return res.status(404).json({ success: false, message: 'Laboratory not found.' });
  res.json({ success: true, message: 'Equipment updated.', data: { lab } });
};

const getAvailableLabs = async (req, res) => {
  const { departmentId, type, day, period } = req.query;
  const query = { createdBy: req.user.id, status: 'operational', isActive: true };
  if (departmentId) query.departmentId = departmentId;
  if (type) query.type = type;

  let labs = await Laboratory.find(query).sort({ name: 1 });

  if (day && period) {
    labs = labs.filter((lab) => {
      const occupied = (lab.currentOccupancy || []).some(
        (o) => o.day === day && o.period === parseInt(period)
      );
      return !occupied;
    });
  }

  res.json({ success: true, data: { labs } });
};

const deleteLaboratory = async (req, res) => {
  const lab = await Laboratory.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
  if (!lab) return res.status(404).json({ success: false, message: 'Laboratory not found.' });
  res.json({ success: true, message: 'Laboratory deleted.' });
};

module.exports = { createLaboratory, getLaboratories, getLaboratory, updateLaboratory, updateEquipment, getAvailableLabs, deleteLaboratory };
