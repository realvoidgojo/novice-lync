
import { Navigate } from "react-router-dom";

const Certifications = () => {
  // Check if user is logged in
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
  
  // If logged in, redirect to the dashboard achievements page
  if (isLoggedIn) {
    return <Navigate to="/dashboard/achievements" replace />;
  }
  
  // If not logged in, redirect to auth
  return <Navigate to="/auth" replace />;
};

export default Certifications;
