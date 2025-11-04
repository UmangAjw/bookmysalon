import React from "react";
import {
  Paper,
  Typography,
  Box,
  Button,
  IconButton,
  Tooltip,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import type { ServiceInput } from "../../types/service";

interface Props {
  services: ServiceInput[];
  onEdit: (s: ServiceInput) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

const ServiceSection: React.FC<Props> = ({
  services,
  onEdit,
  onDelete,
  onAdd,
}) => (
  <Paper sx={{ p: 3 }}>
    <Box display="flex" justifyContent="space-between" alignItems="center">
      <Typography variant="h5">Services</Typography>
      <Button variant="contained" onClick={onAdd}>
        + Add Service
      </Button>
    </Box>

    {services.length > 0 ? (
      services.map((s) => (
        <Box
          key={s.serviceId}
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 1,
          }}
        >
          <Typography>
            <strong>{s.name}</strong> — {s.duration} mins — ${s.price}
          </Typography>
          <Box>
            <Tooltip title="Edit">
              <IconButton
                size="small"
                color="primary"
                onClick={() => onEdit(s)}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton
                size="small"
                color="error"
                onClick={() => onDelete(s.serviceId)}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      ))
    ) : (
      <Typography>No services available.</Typography>
    )}
  </Paper>
);

export default ServiceSection;
