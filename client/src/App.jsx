import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardListPage from './pages/DashboardListPage.jsx';
import DashboardBuilderPage from './pages/DashboardBuilderPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// Phase 2 wraps the dashboard routes in a protected route.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/dashboards" replace />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="dashboards" element={<DashboardListPage />} />
        <Route path="dashboards/:id" element={<DashboardBuilderPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
