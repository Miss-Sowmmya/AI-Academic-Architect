/**
 * seed.js — Development seed script
 * Populates the database with a sample institution, department, program,
 * and admin user so the application can be demonstrated immediately.
 *
 * Usage: node seed.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

const User       = require('./models/User');
const Department = require('./models/Department');
const Program    = require('./models/Program');
const Faculty    = require('./models/Faculty');
const Classroom  = require('./models/Classroom');
const Laboratory = require('./models/Laboratory');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_academic_architect';

const seed = async () => {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB for seeding.');

  // Clear existing seed data
  await Promise.all([
    User.deleteMany({ email: 'admin@aiarchitect.edu' }),
    Department.deleteMany({ shortName: 'IT' }),
  ]);

  // ── Admin User ───────────────────────────────────────────────────────────────
  const admin = await User.create({
    name: 'Dr. S. Ramesh',
    email: 'admin@aiarchitect.edu',
    password: 'Admin@1234',
    role: 'admin',
    institution: 'Sri Manakula Vinayagar Engineering College',
    designation: 'Dean of Academics',
  });
  console.log('Created admin user:', admin.email);

  // ── Department ───────────────────────────────────────────────────────────────
  const dept = await Department.create({
    createdBy: admin._id,
    name: 'Department of Information Technology',
    shortName: 'IT',
    code: 'IT',
    institution: 'Sri Manakula Vinayagar Engineering College',
    establishedYear: 1985,
    vision: 'To be a globally recognized centre of excellence in computing and intelligent systems.',
    mission: 'To produce world-class engineers and researchers who drive innovation.',
    hodName: 'Dr. R. Raju',
    status: 'active',
  });
  console.log('Created department:', dept.shortName);

  // ── Program ──────────────────────────────────────────────────────────────────
  const program = await Program.create({
  createdBy: admin._id,
  name: 'Information Technology',
  shortName: 'IT',
  degree: 'B.Tech',
  specialization: 'Information Technology',
  institution: 'Sri Manakula Vinayagar Engineering College',
  institutionType: 'Autonomous',
  duration: { years: 4, semesters: 8 },
  totalCredits: 192,
  creditsPerSemester: 24,
  regulationYear: '2023',
  status: 'active',
  description:
    'A four-year undergraduate Information Technology program focused on Software Engineering, Artificial Intelligence, Cloud Computing, Cyber Security, Data Science, Full Stack Development, Networking, and emerging technologies.',
});

  // Link program to department
  dept.programs.push({ programId: program._id, programName: program.name, degree: program.degree, isActive: true });
  await dept.save();

  // ── Sample Faculty ────────────────────────────────────────────────────────────
  const faculty = await Faculty.create({
    createdBy: admin._id,
    departmentId: dept._id,
    name: 'Mr. R. Vijaya Prabhu',
    employeeId: 'EMP001',
    email: 'vp@smvec.ac.in',
    department: dept.name,
    designation: 'Associate Professor',
    specialization: ['Information Technology', 'Blockchain Technology', 'Computer Vision'],
    experienceYears: { total: 12, teaching: 10, industry: 2, research: 8 },
    maxWeeklyHours: 18,
    currentWeeklyHours: 0,
    utilizationPercent: 0,
    status: 'active',
  });
  console.log('Created faculty:', faculty.name);

  dept.facultyIds.push(faculty._id);
  dept.facultyCount.total = 1;
  dept.facultyCount.associateProfessors = 1;
  await dept.save();

  // ── Classrooms ────────────────────────────────────────────────────────────────
  const classroomData = [
    { roomNumber: 'LH-101', name: 'Lecture Hall 101', type: 'lecture_hall', capacity: 60, block: 'A', floor: 1 },
    { roomNumber: 'LH-102', name: 'Lecture Hall 102', type: 'lecture_hall', capacity: 60, block: 'A', floor: 1 },
    { roomNumber: 'SH-201', name: 'Seminar Hall', type: 'seminar_hall', capacity: 30, block: 'B', floor: 2 },
  ];
  await Classroom.insertMany(classroomData.map((c) => ({ ...c, departmentId: dept._id, createdBy: admin._id, facilities: { projector: true, smartBoard: c.type === 'seminar_hall', ac: true, wifi: true } })));
  console.log('Created', classroomData.length, 'classrooms');

  // ── Laboratories ──────────────────────────────────────────────────────────────
  const labData = [
    { name: 'AI & Machine Learning Lab', type: 'ai_ml_lab', capacity: 30, systemsCount: 30 },
    { name: 'Cloud Computing Lab', type: 'cloud_lab', capacity: 25, systemsCount: 25 },
    { name: 'Programming Lab', type: 'computer_lab', capacity: 40, systemsCount: 40 },
  ];
  await Laboratory.insertMany(labData.map((l) => ({
    ...l, departmentId: dept._id, createdBy: admin._id,
    infrastructure: { internetSpeed: '1Gbps', networkType: 'LAN+WiFi', ac: true, ups: true, projector: true },
    status: 'operational',
  })));
  console.log('Created', labData.length, 'laboratories');

  console.log('\n✅ Seed complete.');
  console.log('   Admin login: admin@aiarchitect.edu / Admin@1234');
  console.log('   Department : IT');
  console.log('   Program    : B.Tech Information Technology\n');
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
