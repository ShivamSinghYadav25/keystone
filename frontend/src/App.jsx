import { Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import ForgotPassword from "./pages/ForgotPassword";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Notifications from "./pages/Notifications";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import Sites from "./pages/Sites";
import Technicians from "./pages/Technicians";
import Users from "./pages/Users";
import WorkHistory from "./pages/WorkHistory";
import WorkOrderDetail from "./pages/WorkOrderDetail";
import WorkOrders from "./pages/WorkOrders";
import { useAuth } from "./context/AuthContext";

function HomeRoute() {
  const { can } = useAuth();
  if (!can(["VIEW_DASHBOARD", "VIEW_WO"])) {
    return <Navigate to="/work-orders" replace />;
  }
  return <Dashboard />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<HomeRoute />} />
        <Route
          path="/work-orders"
          element={
            <ProtectedRoute permissions={["VIEW_WO", "VIEW_OWN_REQUEST"]}>
              <WorkOrders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/work-orders/:id"
          element={
            <ProtectedRoute permissions={["VIEW_WO", "VIEW_OWN_REQUEST"]}>
              <WorkOrderDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/work-history"
          element={
            <ProtectedRoute permissions={["VIEW_WO"]}>
              <WorkHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customers"
          element={
            <ProtectedRoute permissions={["VIEW_CUSTOMER"]}>
              <Customers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sites"
          element={
            <ProtectedRoute permissions={["VIEW_SITE"]}>
              <Sites />
            </ProtectedRoute>
          }
        />
        <Route
          path="/technicians"
          element={
            <ProtectedRoute permissions={["VIEW_WO", "VIEW_USER"]}>
              <Technicians />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute permissions={["SEND_NOTIFICATION"]}>
              <Notifications />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <Users />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
