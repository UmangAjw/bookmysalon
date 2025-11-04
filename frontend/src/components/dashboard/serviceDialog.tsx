import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Stack,
  CircularProgress,
  Typography,
} from "@mui/material";
import type { ServiceInput } from "../../types/service";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<ServiceInput, "salonId" | "serviceId">,
    serviceId?: string
  ) => Promise<void>;
  service?: ServiceInput | null;
}

const ServiceDialog: React.FC<Props> = ({ open, onClose, onSave, service }) => {
  const [formData, setFormData] = useState({
    name: "",
    duration: 30,
    price: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setFormData({
        name: service.name,
        duration: service.duration,
        price: service.price,
      });
    } else {
      setFormData({ name: "", duration: 30, price: 0 });
    }
    setError(null); // reset previous errors
  }, [service, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === "duration" || name === "price" ? Number(value) : value,
    });
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setError("Service name is required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onSave(formData, service?.serviceId);
      onClose();
    } catch (err: any) {
      console.log(err);
      setError(err.response?.data?.error || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>{service ? "Edit Service" : "Add Service"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1, minWidth: 300 }}>
          <TextField
            name="name"
            label="Service Name"
            value={formData.name}
            onChange={handleChange}
            fullWidth
            disabled={loading} // lock input while loading
          />
          <TextField
            name="duration"
            label="Duration (mins)"
            type="number"
            value={formData.duration}
            onChange={handleChange}
            fullWidth
            disabled={loading}
          />
          <TextField
            name="price"
            label="Price ($)"
            type="number"
            value={formData.price}
            onChange={handleChange}
            fullWidth
            disabled={loading}
          />

          {/* Global error message below all fields */}
          {error && (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              {error}
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={18} /> : null}
        >
          {service ? "Update" : "Add"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ServiceDialog;
