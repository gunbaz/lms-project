import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useAuth } from './hooks/useAuth';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Loading from './components/Loading';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import CreateCourse from './pages/CreateCourse';
import AddContent from './pages/AddContent';
import CreateAssignment from './pages/CreateAssignment';
import SubmitAssignment from './pages/SubmitAssignment';
import AssignmentSubmissions from './pages/AssignmentSubmissions';
import Grades from './pages/Grades';
import QuestionBank from './pages/QuestionBank';
import MyExams from './pages/MyExams';
import Exams from './pages/Exams';
import ExamEdit from './pages/ExamEdit';
import ExamQuestions from './pages/ExamQuestions';
import TakeExam from './pages/TakeExam';
import ExamResults from './pages/ExamResults';
import ExamResultsTeacher from './pages/ExamResultsTeacher';
import AvailableCourses from './pages/AvailableCourses';
import CourseEnrollments from './pages/CourseEnrollments';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import './i18n';

// Root redirect component
function RootRedirect() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <Loading fullScreen />;
  }

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />;
}

// Public route wrapper - redirects to dashboard if authenticated
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <Loading fullScreen />;
  }

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={<RootRedirect />} />

      {/* Public routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Protected routes with Layout */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/new" element={<CreateCourse />} />
        <Route path="/courses/:id" element={<CourseDetail />} />
        <Route path="/courses/:id/enrollments" element={<CourseEnrollments />} />
        <Route path="/courses/:id/weeks/:weekId/add-content" element={<AddContent />} />
        <Route path="/courses/:id/weeks/:weekId/add-assignment" element={<CreateAssignment />} />
        <Route path="/assignments/:id/submit" element={<SubmitAssignment />} />
        <Route path="/assignments/:id/submissions" element={<AssignmentSubmissions />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Profile />} />
        <Route path="/my-exams" element={<MyExams />} />
        <Route path="/grades" element={<Grades />} />
        <Route path="/question-bank" element={<QuestionBank />} />
        <Route path="/available-courses" element={<AvailableCourses />} />
        <Route path="/exams" element={<Exams />} />
        <Route path="/exams/:id/edit" element={<ExamEdit />} />
        <Route path="/exams/:id/questions" element={<ExamQuestions />} />
        <Route path="/exams/:id/results" element={<ExamResultsTeacher />} />
        <Route path="/exam/:examId/take" element={<TakeExam />} />
        <Route path="/exam/:examId/results" element={<ExamResults />} />
        <Route path="/users" element={<Dashboard />} />
      </Route>


      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
