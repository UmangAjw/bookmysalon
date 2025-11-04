import React from "react";
import { Grid, Box, Skeleton } from "@mui/material";
import { useSalon } from "../context/salonContext";
import { updateSalon } from "../api/salonApi";

import SalonSection from "../components/dashboard/salonSection";

import type { Salon } from "../types/salon";

const Dashboard: React.FC = () => {
  const { salon, refreshSalon } = useSalon();
  console.log(salon);

  return (
    <Grid
      container
      spacing={3}
      direction="column"
      sx={{ maxWidth: 900, mx: "auto", mt: 4 }}
    >
      {salon ? (
        <SalonSection
          salon={salon}
          onUpdateSalon={async (updatedSalon: Partial<Salon>) => {
            try {
              await updateSalon(salon.salonId, updatedSalon);
              await refreshSalon(); // reload salon from API
            } catch (error) {
              console.error("Failed to update salon:", error);
            }
          }}
        />
      ) : (
        <Box
          sx={{
            p: 3,
            borderRadius: 2,
            bgcolor: "background.paper",
            boxShadow: 1,
          }}
        >
          {/* Title Skeleton */}
          <Skeleton
            variant="text"
            height={40}
            width="60%"
            animation="wave"
            sx={{ mb: 3 }}
          />

          {/* Simulate form fields */}
          {[...Array(4)].map((_, idx) => (
            <Skeleton
              key={idx}
              variant="rectangular"
              height={40}
              animation="wave"
              sx={{ mb: 2, borderRadius: 1 }}
            />
          ))}

          {/* Buttons Skeleton */}
          <Skeleton
            variant="rectangular"
            height={36}
            width={120}
            animation="wave"
            sx={{ mr: 2 }}
          />
          <Skeleton
            variant="rectangular"
            height={36}
            width={120}
            animation="wave"
          />
        </Box>
      )}
    </Grid>
  );
};

export default Dashboard;
