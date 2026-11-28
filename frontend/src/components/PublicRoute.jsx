import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Loader from "./Loader";

// Login/Register pages: logged-in users are sent to the chat page
const PublicRoute = () => {
  const { user, loading } = useAuth();

  if (loading) return <Loader fullScreen />;
  if (user) return <Navigate to="/" replace />;

  return <Outlet />;
};

export default PublicRoute;