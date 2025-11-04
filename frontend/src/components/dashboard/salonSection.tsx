import React, { useState } from "react";
import {
  Paper,
  Box,
  Typography,
  Button,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import type { Salon, BusinessHours } from "../../types/salon";
import SalonForm from "../salonForm";

interface Props {
  salon: Salon;
  onUpdateSalon: (updatedSalon: Omit<Salon, "salonId">) => Promise<void>;
}

const orderedDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const SalonSection: React.FC<Props> = ({ salon, onUpdateSalon }) => {
  const [openDialog, setOpenDialog] = useState(false);

  const renderBusinessHours = (hours: Record<string, BusinessHours>) => (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Day</TableCell>
          <TableCell>Open</TableCell>
          <TableCell>Close</TableCell>
          <TableCell>Status</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {orderedDays.map((day) => {
          const info = hours[day];
          return (
            <TableRow key={day}>
              <TableCell>{day}</TableCell>
              <TableCell>{info?.closed ? "—" : info?.open || "—"}</TableCell>
              <TableCell>{info?.closed ? "—" : info?.close || "—"}</TableCell>
              <TableCell
                sx={{
                  color: info?.closed ? "error.main" : "success.main",
                  fontWeight: 600,
                }}
              >
                {info?.closed ? "Closed" : "Open"}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );

  const handleSubmit = async (data: Omit<Salon, "salonId">) => {
    await onUpdateSalon(data);
    setOpenDialog(false);
  };

  return (
    <>
      <Paper sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h4">{salon.name}</Typography>
          <Button variant="outlined" onClick={() => setOpenDialog(true)}>
            Edit Salon
          </Button>
        </Box>

        <Typography sx={{ mt: 1 }}>
          <strong>Address:</strong>{" "}
          {[
            salon.address.streetNumber,
            salon.address.unit,
            salon.address.streetName,
            salon.address.city,
            salon.address.province,
            salon.address.postalCode,
            salon.address.country,
          ]
            .filter(Boolean)
            .join(", ")}
        </Typography>

        <Divider sx={{ my: 2 }} />

        <Typography variant="h6" gutterBottom>
          Business Hours
        </Typography>

        {salon.businessHours ? (
          renderBusinessHours(salon.businessHours)
        ) : (
          <Typography>No business hours found.</Typography>
        )}
      </Paper>

      {/* Edit Salon Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Edit Salon</DialogTitle>
        <DialogContent>
          <SalonForm initialData={salon} onSubmit={handleSubmit} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default SalonSection;
