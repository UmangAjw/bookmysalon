import React from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  TextField,
  Select,
  MenuItem,
  Button,
  InputAdornment,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import { useNavigate } from "react-router-dom";
import { useEndUser } from "../context/endUserContext";

const EndUserSideBar: React.FC = () => {
  const navigate = useNavigate();
  const { cities, city, searchTerm, setCity, setSearchTerm } = useEndUser();

  return (
    <AppBar
      position="static"
      sx={{
        backgroundColor: "#ffffff",
        boxShadow: "0px 2px 6px rgba(0,0,0,0.08)",
        color: "#000",
      }}
    >
      <Toolbar
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 2,
        }}
      >
        <Typography
          variant="h6"
          sx={{
            fontWeight: "bold",
            color: "#1976d2",
            cursor: "pointer",
            fontFamily: "Poppins, sans-serif",
          }}
          onClick={() => navigate("/salons")}
        >
          BookMySalon
        </Typography>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            flex: 1,
            maxWidth: 700,
          }}
        >
          <TextField
            placeholder="Search salon by name..."
            size="small"
            variant="outlined"
            fullWidth
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
            sx={{
              backgroundColor: "#fafafa",
              borderRadius: "8px",
            }}
          />

          <Select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            size="small"
            startAdornment={
              <InputAdornment position="start">
                <LocationOnIcon color="action" />
              </InputAdornment>
            }
            sx={{
              minWidth: 180,
              backgroundColor: "#fafafa",
              borderRadius: "8px",
            }}
          >
            {cities.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </Select>

          <Button
            variant="contained"
            sx={{
              backgroundColor: "#1976d2",
              textTransform: "none",
              fontWeight: 600,
              borderRadius: "8px",
            }}
            onClick={() => navigate("/salons")}
          >
            Search
          </Button>
        </Box>

        <Button
          variant="outlined"
          color="primary"
          onClick={() => navigate("/login")}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: "8px",
          }}
        >
          Salon Admin SignIn
        </Button>
      </Toolbar>
    </AppBar>
  );
};

export default EndUserSideBar;
