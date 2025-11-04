import { useState } from "react";
import { TextField, Button, Stack, Typography } from "@mui/material";
import type { ServiceInput } from "../types/service";

interface ServiceFormProps {
  initialData?: Partial<ServiceInput>;
  onSubmit: (
    data: Omit<ServiceInput, "serviceId" | "salonId">
  ) => Promise<void>;
}

const ServiceForm: React.FC<ServiceFormProps> = ({ initialData, onSubmit }) => {
  const [name, setName] = useState(initialData?.name || "");
  const [duration, setDuration] = useState(initialData?.duration || 0);
  const [price, setPrice] = useState(initialData?.price || 0);

  const handleSubmit = async () => {
    await onSubmit({ name, duration, price });
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 800, mx: "auto", mt: 4, px: 2 }}>
      <Typography variant="h5">Service Details</Typography>
      <TextField
        label="Service Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        fullWidth
      />
      <TextField
        label="Duration (minutes)"
        type="number"
        value={duration}
        onChange={(e) => setDuration(Number(e.target.value))}
        fullWidth
      />
      <TextField
        label="Price"
        type="number"
        value={price}
        onChange={(e) => setPrice(Number(e.target.value))}
        fullWidth
      />
      <Button variant="contained" onClick={handleSubmit}>
        Save Service
      </Button>
    </Stack>
  );
};

export default ServiceForm;
