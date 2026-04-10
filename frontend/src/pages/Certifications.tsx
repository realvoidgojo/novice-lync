
import { Navigate } from "react-router-dom";

const Certifications = () => {
  // Check if user is logged in
    const token = localStorage.getItem("token");
  
  // If logged in, redirect to the dashboard achievements page
  if (token) {
    return <Navigate to="/dashboard/achievements" replace />;
  }
  
  // If not logged in, redirect to auth
  return <Navigate to="/auth" replace />;
};

export default Certifications;
