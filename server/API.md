# AI Academic Architect — API Reference

Base URL: `http://localhost:5000/api`

## Authentication
All endpoints except `/auth/register` and `/auth/login` require:
```
Authorization: Bearer <jwt_token>
```

---

## AUTH `/api/auth`
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register new user |
| POST | `/login` | Login and receive JWT |
| GET | `/me` | Get current user profile |
| PUT | `/profile` | Update profile |
| PUT | `/change-password` | Change password |

---

## PROGRAMS `/api/programs`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List all programs |
| POST | `/` | Create program |
| GET | `/:id` | Get program |
| PUT | `/:id` | Update program |
| DELETE | `/:id` | Delete program |
| PATCH | `/:id/status` | Update status |

---

## GRADUATE PROFILES `/api/graduate-profiles`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/by-program/:programId` | Get by program |
| GET | `/` | List profiles |
| POST | `/` | Create profile |
| GET | `/:id` | Get profile |
| PUT | `/:id` | Update profile |
| DELETE | `/:id` | Delete profile |

---

## SUBJECTS `/api/subjects`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/by-semester?programId=` | Get subjects grouped by semester |
| GET | `/:id/dependencies` | Get prerequisite chain |
| GET | `/` | List subjects |
| POST | `/` | Create subject |
| POST | `/bulk` | Bulk create subjects |
| GET | `/:id` | Get subject |
| PUT | `/:id` | Update subject |
| DELETE | `/:id` | Soft delete subject |
| PATCH | `/:id/assign-faculty` | Assign faculty to subject |

---

## SYLLABI `/api/syllabi`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/by-subject/:subjectId` | Get by subject |
| POST | `/generate` | AI generate syllabus |
| GET | `/` | List syllabi |
| POST | `/` | Create syllabus |
| GET | `/:id` | Get syllabus |
| PUT | `/:id` | Update syllabus |
| DELETE | `/:id` | Delete syllabus |
| PATCH | `/:id/status` | Update status |

---

## KNOWLEDGE GRAPHS `/api/knowledge-graphs`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/by-program/:programId` | Get graph for program |
| POST | `/generate` | AI generate graph |
| GET | `/:id/learning-path?targetSubjectId=` | Get learning path |
| GET | `/` | List graphs |
| POST | `/` | Create graph |
| GET | `/:id` | Get graph |
| PUT | `/:id` | Update graph |
| DELETE | `/:id` | Delete graph |
| POST | `/:id/nodes` | Add node |
| POST | `/:id/edges` | Add edge |
| DELETE | `/:id/nodes/:nodeId` | Remove node |

---

## TIMETABLES `/api/timetables`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/by-program/:programId` | Get by program |
| POST | `/generate` | AI generate & optimize |
| GET | `/` | List timetables |
| POST | `/` | Create timetable |
| GET | `/:id` | Get timetable |
| PUT | `/:id` | Update timetable |
| DELETE | `/:id` | Delete timetable |
| GET | `/:id/validate` | Validate conflicts |
| PUT | `/:id/slots` | Update single slot |
| PATCH | `/:id/publish` | Publish timetable |
| GET | `/:id/export` | Export timetable data |

---

## GAP ANALYSIS `/api/gap-analysis`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/by-program/:programId` | Get by program |
| POST | `/generate` | AI generate gap analysis |
| GET | `/` | List analyses |
| POST | `/` | Create analysis |
| GET | `/:id` | Get analysis |
| PUT | `/:id` | Update analysis |
| DELETE | `/:id` | Delete analysis |
| POST | `/:id/apply-recommendation` | Apply recommendation |

---

## CURRICULUM REPORTS `/api/curriculum-reports`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/by-program/:programId` | Get by program |
| POST | `/generate` | Generate full report |
| GET | `/` | List reports |
| POST | `/` | Create report |
| GET | `/:id` | Get report |
| PUT | `/:id` | Update report |
| DELETE | `/:id` | Delete report |
| PATCH | `/:id/approve` | Approve report |
| GET | `/:id/summary` | Get summary |

---

## AI PIPELINE `/api/ai`
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/analyze-goal` | Analyze graduate goal |
| POST | `/generate-curriculum` | Generate full curriculum |
| POST | `/generate-syllabus` | Generate AI syllabus |
| POST | `/generate-knowledge-graph` | Build knowledge graph |
| POST | `/analyze-gaps` | Perform gap analysis |
| POST | `/generate-timetable` | Generate optimized timetable |
| POST | `/recommendations` | Get AI recommendations |
| POST | `/chat` | Chat with AI Copilot |
| POST | `/pipeline` | Run full AI pipeline |

---

## STUDENTS `/api/students`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/section-summary` | Section-wise summary |
| GET | `/` | List students |
| POST | `/` | Create student |
| POST | `/bulk` | Bulk import |
| GET | `/:id` | Get student |
| PUT | `/:id` | Update student |
| DELETE | `/:id` | Delete student |
| PUT | `/:id/academic-records` | Update records |
| PUT | `/:id/skills` | Update skills |
| GET | `/:id/skill-gaps` | Get skill gaps |
| GET | `/:id/progress` | Get learning progress |

---

## FACULTY `/api/faculty`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/available-for-slot` | Available faculty for slot |
| GET | `/workload-analytics` | Department workload |
| GET | `/by-domain` | Faculty by domain |
| GET | `/` | List faculty |
| POST | `/` | Create faculty |
| GET | `/:id` | Get faculty |
| PUT | `/:id` | Update faculty |
| DELETE | `/:id` | Delete faculty |
| POST | `/:id/assign-subject` | Assign subject |
| DELETE | `/:id/subjects/:subjectId` | Remove subject |
| PUT | `/:id/availability` | Update availability |

---

## DEPARTMENTS `/api/departments`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List departments |
| POST | `/` | Create department |
| GET | `/:id` | Get department |
| PUT | `/:id` | Update department |
| DELETE | `/:id` | Delete department |
| POST | `/:id/sync` | Sync counts |
| POST | `/:id/programs` | Add program |
| POST | `/:id/faculty` | Add faculty |
| GET | `/:id/analytics` | Get analytics |

---

## CLASSROOMS `/api/classrooms`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/available` | Available rooms |
| GET | `/` | List classrooms |
| POST | `/` | Create classroom |
| GET | `/:id` | Get classroom |
| PUT | `/:id` | Update classroom |
| DELETE | `/:id` | Delete classroom |

---

## LABORATORIES `/api/laboratories`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/available` | Available labs |
| GET | `/` | List labs |
| POST | `/` | Create lab |
| GET | `/:id` | Get lab |
| PUT | `/:id` | Update lab |
| DELETE | `/:id` | Delete lab |
| PUT | `/:id/equipment` | Update equipment |

---

## ANALYTICS `/api/analytics`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/overview` | Platform overview |
| GET | `/program/:programId` | Program analytics |
| GET | `/students` | Student analytics |
| GET | `/faculty` | Faculty analytics |
| GET | `/department/:departmentId` | Department analytics |
| GET | `/resources` | Resource utilization |
| GET | `/timetable-efficiency` | Timetable efficiency |
| GET | `/curriculum-health-trend` | Health trend |

---

## CONFLICTS `/api/conflicts`
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/detect/:timetableId` | Detect all conflicts |
| GET | `/workload` | Workload conflicts |
| GET | `/prerequisites/:programId` | Prerequisite violations |
| PATCH | `/:timetableId/resolve/:conflictIndex` | Mark resolved |
