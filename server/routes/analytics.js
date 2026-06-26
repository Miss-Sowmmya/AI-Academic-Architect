const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getPlatformOverview, getProgramAnalytics, getStudentAnalytics,
  getFacultyAnalytics, getDepartmentAnalytics, getResourceUtilization,
  getTimetableEfficiency, getCurriculumHealthTrend,
} = require('../controllers/analyticsController');

router.use(protect);

router.get('/overview', getPlatformOverview);
router.get('/program/:programId', getProgramAnalytics);
router.get('/students', getStudentAnalytics);
router.get('/faculty', getFacultyAnalytics);
router.get('/department/:departmentId', getDepartmentAnalytics);
router.get('/resources', getResourceUtilization);
router.get('/timetable-efficiency', getTimetableEfficiency);
router.get('/curriculum-health-trend', getCurriculumHealthTrend);

module.exports = router;
