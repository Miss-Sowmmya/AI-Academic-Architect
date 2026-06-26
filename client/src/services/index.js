import api from './api';

// ── Auth ────────────────────────────────────────────────────────────────────
export const authService = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  me:       ()     => api.get('/auth/me'),
  updateProfile:   (data) => api.put('/auth/profile', data),
  changePassword:  (data) => api.put('/auth/change-password', data),
};

// ── Programs ────────────────────────────────────────────────────────────────
export const programService = {
  create:       (data)      => api.post('/programs', data),
  getAll:       (params)    => api.get('/programs', { params }),
  getOne:       (id)        => api.get(`/programs/${id}`),
  update:       (id, data)  => api.put(`/programs/${id}`, data),
  delete:       (id)        => api.delete(`/programs/${id}`),
  updateStatus: (id, status)=> api.patch(`/programs/${id}/status`, { status }),
};

// ── Graduate Profiles ────────────────────────────────────────────────────────
export const profileService = {
  create:       (data)   => api.post('/graduate-profiles', data),
  getAll:       (params) => api.get('/graduate-profiles', { params }),
  getOne:       (id)     => api.get(`/graduate-profiles/${id}`),
  getByProgram: (pid)    => api.get(`/graduate-profiles/by-program/${pid}`),
  update:       (id, d)  => api.put(`/graduate-profiles/${id}`, d),
  delete:       (id)     => api.delete(`/graduate-profiles/${id}`),
};

// ── Subjects ────────────────────────────────────────────────────────────────
export const subjectService = {
  create:          (data)     => api.post('/subjects', data),
  getAll:          (params)   => api.get('/subjects', { params }),
  getOne:          (id)       => api.get(`/subjects/${id}`),
  update:          (id, d)    => api.put(`/subjects/${id}`, d),
  delete:          (id)       => api.delete(`/subjects/${id}`),
  bulk:            (data)     => api.post('/subjects/bulk', data),
  getBySemester:   (programId)=> api.get('/subjects/by-semester', { params: { programId } }),
  getDependencies: (id)       => api.get(`/subjects/${id}/dependencies`),
  assignFaculty:   (id, d)    => api.patch(`/subjects/${id}/assign-faculty`, d),
};

// ── Syllabi ─────────────────────────────────────────────────────────────────
export const syllabusService = {
  create:         (data)  => api.post('/syllabi', data),
  getAll:         (params)=> api.get('/syllabi', { params }),
  getOne:         (id)    => api.get(`/syllabi/${id}`),
  getBySubject:   (sid)   => api.get(`/syllabi/by-subject/${sid}`),
  update:         (id, d) => api.put(`/syllabi/${id}`, d),
  delete:         (id)    => api.delete(`/syllabi/${id}`),
  updateStatus:   (id, s) => api.patch(`/syllabi/${id}/status`, { status: s }),
  generate:       (data)  => api.post('/syllabi/generate', data),
};

// ── Knowledge Graphs ─────────────────────────────────────────────────────────
export const graphService = {
  getAll:       (params) => api.get('/knowledge-graphs', { params }),
  getOne:       (id)     => api.get(`/knowledge-graphs/${id}`),
  getByProgram: (pid)    => api.get(`/knowledge-graphs/by-program/${pid}`),
  generate:     (data)   => api.post('/knowledge-graphs/generate', data),
  getLearningPath:(id,tgt)=> api.get(`/knowledge-graphs/${id}/learning-path`, { params:{ targetSubjectId: tgt } }),
  update:       (id, d)  => api.put(`/knowledge-graphs/${id}`, d),
  delete:       (id)     => api.delete(`/knowledge-graphs/${id}`),
  addNode:      (id, d)  => api.post(`/knowledge-graphs/${id}/nodes`, d),
  addEdge:      (id, d)  => api.post(`/knowledge-graphs/${id}/edges`, d),
  removeNode:   (id, nid)=> api.delete(`/knowledge-graphs/${id}/nodes/${nid}`),
};

// ── Timetables ───────────────────────────────────────────────────────────────
export const timetableService = {
  getAll:       (params) => api.get('/timetables', { params }),
  getOne:       (id)     => api.get(`/timetables/${id}`),
  getByProgram: (pid, sem)=> api.get(`/timetables/by-program/${pid}`, { params:{ semester: sem } }),
  generate:     (data)   => api.post('/timetables/generate', data),
  create:       (data)   => api.post('/timetables', data),
  update:       (id, d)  => api.put(`/timetables/${id}`, d),
  delete:       (id)     => api.delete(`/timetables/${id}`),
  validate:     (id)     => api.get(`/timetables/${id}/validate`),
  updateSlot:   (id, d)  => api.put(`/timetables/${id}/slots`, d),
  publish:      (id)     => api.patch(`/timetables/${id}/publish`),
  export:       (id)     => api.get(`/timetables/${id}/export`),
};

// ── Gap Analysis ─────────────────────────────────────────────────────────────
export const gapService = {
  getAll:       (params) => api.get('/gap-analysis', { params }),
  getOne:       (id)     => api.get(`/gap-analysis/${id}`),
  getByProgram: (pid)    => api.get(`/gap-analysis/by-program/${pid}`),
  generate:     (data)   => api.post('/gap-analysis/generate', data),
  update:       (id, d)  => api.put(`/gap-analysis/${id}`, d),
  delete:       (id)     => api.delete(`/gap-analysis/${id}`),
  applyRec:     (id, idx)=> api.post(`/gap-analysis/${id}/apply-recommendation`, { recommendationIndex: idx }),
};

// ── Curriculum Reports ────────────────────────────────────────────────────────
export const reportService = {
  getAll:       (params) => api.get('/curriculum-reports', { params }),
  getOne:       (id)     => api.get(`/curriculum-reports/${id}`),
  getByProgram: (pid)    => api.get(`/curriculum-reports/by-program/${pid}`),
  generate:     (data)   => api.post('/curriculum-reports/generate', data),
  approve:      (id)     => api.patch(`/curriculum-reports/${id}/approve`),
  getSummary:   (id)     => api.get(`/curriculum-reports/${id}/summary`),
  update:       (id, d)  => api.put(`/curriculum-reports/${id}`, d),
  delete:       (id)     => api.delete(`/curriculum-reports/${id}`),
};

// ── AI ───────────────────────────────────────────────────────────────────────
export const aiService = {
  analyzeGoal:        (data) => api.post('/ai/analyze-goal', data),
  generateCurriculum: (data) => api.post('/ai/generate-curriculum', data),
  generateSyllabus:   (data) => api.post('/ai/generate-syllabus', data),
  generateGraph:      (data) => api.post('/ai/generate-knowledge-graph', data),
  analyzeGaps:        (data) => api.post('/ai/analyze-gaps', data),
  generateTimetable:  (data) => api.post('/ai/generate-timetable', data),
  getRecommendations: (data) => api.post('/ai/recommendations', data),
  chat:               (data) => api.post('/ai/chat', data),
  runPipeline:        (data) => api.post('/ai/pipeline', data),
};

// ── Students ─────────────────────────────────────────────────────────────────
export const studentService = {
  create:          (data)   => api.post('/students', data),
  bulk:            (data)   => api.post('/students/bulk', data),
  getAll:          (params) => api.get('/students', { params }),
  getOne:          (id)     => api.get(`/students/${id}`),
  update:          (id, d)  => api.put(`/students/${id}`, d),
  delete:          (id)     => api.delete(`/students/${id}`),
  updateRecords:   (id, d)  => api.put(`/students/${id}/academic-records`, d),
  updateSkills:    (id, d)  => api.put(`/students/${id}/skills`, d),
  getSkillGaps:    (id)     => api.get(`/students/${id}/skill-gaps`),
  getProgress:     (id)     => api.get(`/students/${id}/progress`),
  getSectionSummary:(p)     => api.get('/students/section-summary', { params: p }),
};

// ── Faculty ──────────────────────────────────────────────────────────────────
export const facultyService = {
  create:           (data)   => api.post('/faculty', data),
  getAll:           (params) => api.get('/faculty', { params }),
  getOne:           (id)     => api.get(`/faculty/${id}`),
  update:           (id, d)  => api.put(`/faculty/${id}`, d),
  delete:           (id)     => api.delete(`/faculty/${id}`),
  assignSubject:    (id, d)  => api.post(`/faculty/${id}/assign-subject`, d),
  unassignSubject:  (id, sid, sec) => api.delete(`/faculty/${id}/subjects/${sid}`, { params:{ section: sec } }),
  updateAvailability:(id, d) => api.put(`/faculty/${id}/availability`, d),
  getAvailableForSlot:(p)    => api.get('/faculty/available-for-slot', { params: p }),
  getWorkloadAnalytics:(deptId)=> api.get('/faculty/workload-analytics', { params:{ departmentId: deptId } }),
  getByDomain:      (p)      => api.get('/faculty/by-domain', { params: p }),
};

// ── Departments ──────────────────────────────────────────────────────────────
export const departmentService = {
  create:     (data)   => api.post('/departments', data),
  getAll:     (params) => api.get('/departments', { params }),
  getOne:     (id)     => api.get(`/departments/${id}`),
  update:     (id, d)  => api.put(`/departments/${id}`, d),
  delete:     (id)     => api.delete(`/departments/${id}`),
  sync:       (id)     => api.post(`/departments/${id}/sync`),
  addProgram: (id, pid)=> api.post(`/departments/${id}/programs`, { programId: pid }),
  addFaculty: (id, fid)=> api.post(`/departments/${id}/faculty`, { facultyId: fid }),
  getAnalytics:(id)    => api.get(`/departments/${id}/analytics`),
};

// ── Classrooms ───────────────────────────────────────────────────────────────
export const classroomService = {
  create:    (data)   => api.post('/classrooms', data),
  getAll:    (params) => api.get('/classrooms', { params }),
  getOne:    (id)     => api.get(`/classrooms/${id}`),
  update:    (id, d)  => api.put(`/classrooms/${id}`, d),
  delete:    (id)     => api.delete(`/classrooms/${id}`),
  available: (params) => api.get('/classrooms/available', { params }),
};

// ── Laboratories ─────────────────────────────────────────────────────────────
export const laboratoryService = {
  create:          (data)   => api.post('/laboratories', data),
  getAll:          (params) => api.get('/laboratories', { params }),
  getOne:          (id)     => api.get(`/laboratories/${id}`),
  update:          (id, d)  => api.put(`/laboratories/${id}`, d),
  delete:          (id)     => api.delete(`/laboratories/${id}`),
  updateEquipment: (id, d)  => api.put(`/laboratories/${id}/equipment`, d),
  available:       (params) => api.get('/laboratories/available', { params }),
};

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsService = {
  overview:         ()     => api.get('/analytics/overview'),
  program:          (pid)  => api.get(`/analytics/program/${pid}`),
  students:         (p)    => api.get('/analytics/students', { params: p }),
  faculty:          (p)    => api.get('/analytics/faculty', { params: p }),
  department:       (did)  => api.get(`/analytics/department/${did}`),
  resources:        (p)    => api.get('/analytics/resources', { params: p }),
  timetableEfficiency:(p)  => api.get('/analytics/timetable-efficiency', { params: p }),
  curriculumTrend:  (p)    => api.get('/analytics/curriculum-health-trend', { params: p }),
};

// ── Conflicts ─────────────────────────────────────────────────────────────────
export const conflictService = {
  detect:        (tid)      => api.post(`/conflicts/detect/${tid}`),
  workload:      (params)   => api.get('/conflicts/workload', { params }),
  prerequisites: (pid)      => api.get(`/conflicts/prerequisites/${pid}`),
  resolve:       (tid, idx) => api.patch(`/conflicts/${tid}/resolve/${idx}`),
};
