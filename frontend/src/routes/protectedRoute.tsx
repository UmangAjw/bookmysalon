import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { CircularProgress, Box } from "@mui/material";
import { getCurrentAuthenticatedUser } from "../auth/auth";
import AdminLayout from "../layouts/adminLayout";

interface ProtectedRouteProps {
  children: React.ReactNode;
  sideBarToggle?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  sideBarToggle,
  children,
}) => {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await getCurrentAuthenticatedUser();
        setAuthenticated(!!user);
      } catch {
        setAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return sideBarToggle && sideBarToggle === "off" ? (
    <>{children}</>
  ) : (
    <AdminLayout>{children}</AdminLayout>
  );
};

export default ProtectedRoute;
