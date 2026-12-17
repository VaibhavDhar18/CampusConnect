import { Navigate } from "react-router-dom";
import { isLoggedIn } from "../auth.js";

// Pages that need a login. Without a valid token you are sent to /signin.
export function ProtectedRoute({ children }) {
    return isLoggedIn() ? children : <Navigate to="/signin" replace />;
}

// Sign-in page: if you are already logged in, go straight to the dashboard.
export function GuestOnlyRoute({ children }) {
    return isLoggedIn() ? <Navigate to="/dashboard" replace /> : children;
}
