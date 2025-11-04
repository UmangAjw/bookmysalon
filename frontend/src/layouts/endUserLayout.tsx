import React from "react";
import { Box } from "@mui/material";
import EndUserSideBar from "../components/endUserSideBar";
import { EndUserProvider } from "../context/endUserContext";

interface EndUserLayoutProps {
  children: React.ReactNode;
}

const EndUserLayout: React.FC<EndUserLayoutProps> = ({ children }) => {
  return (
    <EndUserProvider>
      <Box
        sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
      >
        {/* Top Navbar */}
        <EndUserSideBar />

        {/* Main content area */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            overflowY: "auto",
            backgroundColor: "#fafafa",
            p: 1,
          }}
        >
          {children}
        </Box>
      </Box>
    </EndUserProvider>
  );
};

export default EndUserLayout;
