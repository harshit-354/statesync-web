import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// This only decides which page to show. The data itself is protected on the
// server by requireAuth, because anyone can change code in their own browser.
export default function ProtectedRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    // Remember the page they wanted, so login can send them back to it.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // If another tab logs in as someone else, the new key makes React rebuild the
  // page from scratch, so nothing from the previous user stays on screen.
  return <Outlet key={user.id} />;
}
