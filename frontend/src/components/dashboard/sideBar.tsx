import React from "react";
import {
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
  Box,
  Divider,
  Button,
  ListItemIcon,
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import { useSalon } from "../../context/salonContext";
import { logout } from "../../auth/auth";

import DashboardIcon from "@mui/icons-material/Dashboard";
import EventIcon from "@mui/icons-material/Event";
import ScheduleIcon from "@mui/icons-material/Schedule";
import PeopleIcon from "@mui/icons-material/People";
import ContentCutIcon from "@mui/icons-material/ContentCut";

import InsightsIcon from "@mui/icons-material/Insights";
import LogoutIcon from "@mui/icons-material/Logout";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";

const drawerWidth = 240;

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { clearSalon } = useSalon();

  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: <DashboardIcon /> },
    { label: "Appointments", path: "/appointments", icon: <EventIcon /> },
    { label: "Schedule", path: "/schedule", icon: <ScheduleIcon /> },
    { label: "Staff", path: "/staff", icon: <PeopleIcon /> },
    { label: "Services", path: "/services", icon: <ContentCutIcon /> },
    { label: "Insights", path: "/insights", icon: <InsightsIcon /> },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      clearSalon();
      navigate("/login");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          boxSizing: "border-box",
          backgroundColor: "#f9fafc",
          borderRight: "1px solid #e0e0e0",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        },
      }}
    >
      {/* --- Top Section --- */}
      <Box>
        <Toolbar>
          <Typography
            variant="h6"
            noWrap
            sx={{
              fontWeight: "bold",
              color: "#1976d2",
              fontFamily: "Poppins, sans-serif",
              letterSpacing: 0.5,
            }}
          >
            BookMySalon
          </Typography>
        </Toolbar>

        <List>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <ListItemButton
                key={item.label}
                onClick={() => navigate(item.path)}
                selected={isActive}
                sx={{
                  borderRadius: "8px",
                  mx: 1,
                  my: 0.5,
                  "&.Mui-selected": {
                    backgroundColor: "#e3f2fd",
                    color: "#1976d2",
                    "& .MuiListItemIcon-root": {
                      color: "#1976d2",
                    },
                  },
                  "&:hover": {
                    backgroundColor: "#f1f5fb",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 40,
                    color: isActive ? "#1976d2" : "#757575",
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: 15,
                    fontWeight: isActive ? 600 : 500,
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      {/* --- Bottom Section --- */}
      <Box sx={{ p: 2 }}>
        <Divider sx={{ mb: 2 }} />

        {/* Profile Button */}
        {(() => {
          const isProfileActive = location.pathname === "/profile";
          return (
            <Button
              fullWidth
              variant={isProfileActive ? "contained" : "outlined"}
              startIcon={<AccountCircleIcon />}
              onClick={() => navigate("/profile")}
              sx={{
                mb: 1.5,
                color: isProfileActive ? "white" : "#1976d2",
                backgroundColor: isProfileActive ? "#1976d2" : "transparent",
                borderColor: "#1976d2",
                fontWeight: 600,
                textTransform: "none",
                "&:hover": {
                  backgroundColor: isProfileActive
                    ? "#1565c0"
                    : "rgba(25, 118, 210, 0.08)",
                  borderColor: "#1976d2",
                },
              }}
            >
              Profile
            </Button>
          );
        })()}

        {/* Logout Button */}
        <Button
          fullWidth
          variant="outlined"
          startIcon={<LogoutIcon />}
          onClick={handleLogout}
          sx={{
            color: "error.main",
            borderColor: "error.main",
            fontWeight: 600,
            textTransform: "none",
            "&:hover": {
              backgroundColor: "rgba(211, 47, 47, 0.08)",
              borderColor: "error.main",
            },
          }}
        >
          Logout
        </Button>
      </Box>
    </Drawer>
  );
};

export default Sidebar;
