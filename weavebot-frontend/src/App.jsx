// src/App.jsx
import { Routes, Route, Navigate, Link, NavLink, useNavigate, Outlet } from "react-router-dom";
import { useAuthStore } from "./store/authStore.js";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Canvas from "./pages/Canvas.jsx";
import Knowledge from "./pages/Knowledge.jsx";
import Automations from "./pages/Automations.jsx";
import Templates from "./pages/Templates.jsx";

function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="brand">⚡ Weavebot</div>
        <nav>
          <NavLink to="/app/dashboard" className={({ isActive }) => (isActive ? "active" : "")}>Pipelines</NavLink>
          <NavLink to="/app/knowledge" className={({ isActive }) => (isActive ? "active" : "")}>Knowledge</NavLink>
          <NavLink to="/app/templates" className={({ isActive }) => (isActive ? "active" : "")}>Templates</NavLink>
          <NavLink to="/app/automations" className={({ isActive }) => (isActive ? "active" : "")}>Automations</NavLink>
        </nav>
        <div className="user">
          <span>{user?.email || "User"}</span>
          <button onClick={() => { logout(); navigate("/login"); }}>Logout</button>
        </div>
      </header>
      <main className="app-body">
        <Outlet />
      </main>
    </div>
  );
}

function RootRedirect() {
  const { isAuthenticated } = useAuthStore();
  return <Navigate to={isAuthenticated ? "/app/dashboard" : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="canvas/:id" element={<Canvas />} />
        <Route path="knowledge" element={<Knowledge />} />
        <Route path="templates" element={<Templates />} />
        <Route path="automations" element={<Automations />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
