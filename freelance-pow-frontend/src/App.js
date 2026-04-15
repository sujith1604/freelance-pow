import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Admin from "./pages/Admin";
import Home from "./pages/Home";
import Users from "./pages/Users";
import Chat from "./pages/Chat";
import Review from "./pages/Review";
import GigDetails from "./pages/GigDetails";
import Order from "./pages/Order";
import Profile from "./pages/Profile";

// ✅ Decode JWT locally and check expiry — no API call needed
const isTokenValid = () => {
  const token = localStorage.getItem("token");
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    if (payload.exp * 1000 < Date.now()) {
      // Token expired — wipe stale data automatically
      localStorage.clear();
      return false;
    }
    return true;
  } catch {
    // Malformed token — wipe it
    localStorage.clear();
    return false;
  }
};

// 🔐 Protect user routes
const PrivateRoute = ({ children }) => {
  return isTokenValid() ? children : <Navigate to="/login" replace />;
};

// 👑 Protect admin routes
const AdminRoute = ({ children }) => {
  if (!isTokenValid()) return <Navigate to="/login" replace />;
  const role = localStorage.getItem("role");
  if (role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
};

function App() {
  const userId = localStorage.getItem("userId");

  return (
    <BrowserRouter>
      <Routes>

        {/* 🌐 Public Routes */}
        <Route path="/" element={<Home />} />

        <Route
          path="/login"
          element={
            isTokenValid() ? (
              localStorage.getItem("role") === "admin" ? (
                <Navigate to="/admin" replace />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            ) : (
              <Login />
            )
          }
        />

        <Route
          path="/register"
          element={
            isTokenValid() ? (
              localStorage.getItem("role") === "admin" ? (
                <Navigate to="/admin" replace />
              ) : (
                <Navigate to="/dashboard" replace />
              )
            ) : (
              <Register />
            )
          }
        />

        {/* 🔐 User Routes */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard userId={userId} />
            </PrivateRoute>
          }
        />

        <Route
          path="/users"
          element={
            <PrivateRoute>
              <Users />
            </PrivateRoute>
          }
        />

        <Route
          path="/chat/:id"
          element={
            <PrivateRoute>
              <Chat />
            </PrivateRoute>
          }
        />

        <Route
          path="/review/:id"
          element={
            <PrivateRoute>
              <Review />
            </PrivateRoute>
          }
        />

        {/* 👑 Admin Route */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <Admin />
            </AdminRoute>
          }
        />

        <Route
          path="/gig/:id"
          element={
            <PrivateRoute>
              <GigDetails />
            </PrivateRoute>
          }
        />

        <Route
          path="/order/:id"
          element={
            <PrivateRoute>
              <Order />
            </PrivateRoute>
          }
        />

        <Route
          path="/profile/:userId"
          element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          }
        />

        {/* ❌ Fallback */}
        <Route path="*" element={<Navigate to="/" />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
