import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { SalonProvider } from "./context/salonContext";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";

import { AuthCheck } from "./components/authCheck";

import ProtectedRoute from "./routes/protectedRoute";

import Dashboard from "./pages/dashboard";

import StaffManagement from "./pages/staffManagement";
import ServiceManagement from "./pages/serviceManagement";
import Appointments from "./pages/appointments";

import Insights from "./pages/insights";
import StaffSchedule from "./pages/staffSchedule";
import RegisterPage from "./pages/registerPage";
import LoginPage from "./pages/loginPage";

import OnboardingPage from "./pages/onboardingPage";
import Profile from "./pages/profile";
import EndUserHome from "./pages/endUserHome";

import EndUserPublicRoute from "./routes/endUserPublicRoute";
import EndUserSalon from "./pages/endUserSalon";
import EndUserAppointmentConfirmation from "./pages/endUserAppointmentConfirmation";

const App: React.FC = () => {
  return (
    <SalonProvider>
      <AuthCheck>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <Routes>
            {/* Public routes */}

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/salons"
              element={
                <EndUserPublicRoute>
                  <EndUserHome />
                </EndUserPublicRoute>
              }
            />

            <Route
              path="/confirmation/:salonId/:appointmentId"
              element={
                <EndUserPublicRoute>
                  <EndUserAppointmentConfirmation />
                </EndUserPublicRoute>
              }
            />
            <Route
              path="/salon/:salonId"
              element={
                <EndUserPublicRoute>
                  <EndUserSalon />
                </EndUserPublicRoute>
              }
            />

            {/* Protected routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/onboarding"
              element={
                <ProtectedRoute sideBarToggle="off">
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/services"
              element={
                <ProtectedRoute>
                  <ServiceManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff"
              element={
                <ProtectedRoute>
                  <StaffManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/appointments"
              element={
                <ProtectedRoute>
                  <Appointments />
                </ProtectedRoute>
              }
            />

            <Route
              path="/insights"
              element={
                <ProtectedRoute>
                  <Insights />
                </ProtectedRoute>
              }
            />
            <Route
              path="/schedule"
              element={
                <ProtectedRoute>
                  <StaffSchedule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </LocalizationProvider>
      </AuthCheck>
    </SalonProvider>
  );
};

export default App;
