import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { Spinner } from "./ui";

function Forbidden({ message }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h2 className="text-lg font-bold text-slate-900">Access restricted</h2>
      <p className="mt-1 text-sm text-slate-500">
        {message ?? "Your role does not have permission to view this page."}
      </p>
      <a href="/work-orders" className="btn-primary mt-4 inline-flex">
        Go to work orders
      </a>
    </div>
  );
}

/**
 * Guards a route by authentication, then by role and/or any-of permissions.
 * Admin bypasses permission checks (mirrors the backend @PreAuthorize rules).
 */
export default function ProtectedRoute({ children, roles, permissions }) {
  const { isAuthenticated, booting, can, hasRole } = useAuth();
  const location = useLocation();

  if (booting) {
    return <Spinner label="Checking your session…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && roles.length > 0 && !hasRole(roles)) {
    return <Forbidden />;
  }

  if (permissions && permissions.length > 0 && !can(permissions)) {
    return <Forbidden />;
  }

  return children;
}
