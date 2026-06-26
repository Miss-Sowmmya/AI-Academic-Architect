import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import MainLayout from './components/layout/MainLayout';
import AuthLayout from './components/layout/AuthLayout';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import GraduateWizardPage from './pages/GraduateWizardPage';
import PipelinePage from './pages/PipelinePage';
import CurriculumDashboardPage from './pages/CurriculumDashboardPage';
import KnowledgeGraphPage from './pages/KnowledgeGraphPage';
import GapAnalysisPage from './pages/GapAnalysisPage';
import SyllabusPage from './pages/SyllabusPage';
import TimetablePage from './pages/TimetablePage';
import CopilotPage from './pages/CopilotPage';
import AnalyticsPage from './pages/AnalyticsPage';
import StudentManagementPage from './pages/StudentManagementPage';
import FacultyManagementPage from './pages/FacultyManagementPage';
import DepartmentManagementPage from './pages/DepartmentManagementPage';
import SettingsPage from './pages/SettingsPage';

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <ThemeProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Protected */}
          <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/wizard" element={<GraduateWizardPage />} />
            <Route path="/pipeline" element={<PipelinePage />} />
            <Route path="/curriculum" element={<CurriculumDashboardPage />} />
            <Route path="/knowledge-graph" element={<KnowledgeGraphPage />} />
            <Route path="/gap-analysis" element={<GapAnalysisPage />} />
            <Route path="/syllabus" element={<SyllabusPage />} />
            <Route path="/timetable" element={<TimetablePage />} />
            <Route path="/copilot" element={<CopilotPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/students" element={<StudentManagementPage />} />
            <Route path="/faculty" element={<FacultyManagementPage />} />
            <Route path="/departments" element={<DepartmentManagementPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ThemeProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
