import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { I18nProvider } from './context/I18nContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import AppLayout from './components/common/AppLayout';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import Dashboard from './pages/Dashboard';
import QuizzesPage from './pages/student/QuizzesPage';
import TakeQuizPage from './pages/student/TakeQuizPage';
import RetentionMistakesPage from './pages/student/RetentionMistakesPage';
import ReverseQuizPage from './pages/student/ReverseQuizPage';
import AnalyticsPage from './pages/student/AnalyticsPage';
import PassportPage from './pages/student/PassportPage';
import KnowledgeMapPage from './pages/student/KnowledgeMapPage';
import LiveBattlePage from './pages/LiveBattlePage';
import QuestionBankPage from './pages/teacher/QuestionBankPage';
import QuizBuilderPage from './pages/teacher/QuizBuilderPage';
import GradingQueuePage from './pages/teacher/GradingQueuePage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import VerifyPassportPage from './pages/VerifyPassportPage';

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify/:hash" element={<VerifyPassportPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/quizzes" element={<QuizzesPage />} />
                <Route path="/quizzes/:id/take" element={<TakeQuizPage />} />
                <Route path="/live" element={<LiveBattlePage />} />
                <Route path="/retention" element={<RetentionMistakesPage />} />
                <Route path="/reverse-quiz" element={<ReverseQuizPage />} />
                <Route path="/knowledge-map" element={<KnowledgeMapPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/passport" element={<PassportPage />} />

                <Route element={<ProtectedRoute allowedRoles={['teacher', 'admin']} />}>
                  <Route path="/teacher/questions" element={<QuestionBankPage />} />
                  <Route path="/teacher/quiz-builder" element={<QuizBuilderPage />} />
                  <Route path="/teacher/grading" element={<GradingQueuePage />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
