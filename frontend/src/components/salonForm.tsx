import { useEffect, useState, useImperativeHandle, forwardRef } from "react";
import {
  Box,
  Stack,
  TextField,
  Typography,
  Paper,
  Switch,
  FormControlLabel,
  Button,
} from "@mui/material";
import type { Salon, BusinessHours } from "../types/salon";

export interface SalonFormRef {
  validate: () => boolean;
  getData: () => Omit<Salon, "salonId">;
}

interface SalonFormProps {
  initialData?: Partial<Salon>;
  onSubmit?: (data: Omit<Salon, "salonId">) => Promise<void>;
  onChange?: (data: Omit<Salon, "salonId">, valid: boolean) => void;
  showSaveButton?: boolean; // ✅ new prop (default true)
}

const daysOfWeek = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const SalonForm = forwardRef<SalonFormRef, SalonFormProps>(
  ({ initialData, onSubmit, showSaveButton = true }, ref) => {
    const [name, setName] = useState(initialData?.name || "");
    const [streetNumber, setStreetNumber] = useState(
      initialData?.address?.streetNumber || ""
    );
    const [streetName, setStreetName] = useState(
      initialData?.address?.streetName || ""
    );
    const [city, setCity] = useState(initialData?.address?.city || "");
    const [province, setProvince] = useState(
      initialData?.address?.province || ""
    );
    const [postalCode, setPostalCode] = useState(
      initialData?.address?.postalCode || ""
    );
    const [country, setCountry] = useState(initialData?.address?.country || "");

    const [businessHours, setBusinessHours] = useState<
      Record<string, BusinessHours>
    >(
      initialData?.businessHours ||
        daysOfWeek.reduce((acc, day) => {
          acc[day] = { open: "09:00", close: "17:00", closed: false };
          return acc;
        }, {} as Record<string, BusinessHours>)
    );

    useEffect(() => {
      if (!initialData) return;

      setName(initialData.name || "");
      setStreetNumber(initialData.address?.streetNumber || "");
      setStreetName(initialData.address?.streetName || "");
      setCity(initialData.address?.city || "");
      setProvince(initialData.address?.province || "");
      setPostalCode(initialData.address?.postalCode || "");
      setCountry(initialData.address?.country || "");
      setBusinessHours(
        initialData.businessHours ||
          daysOfWeek.reduce((acc, day) => {
            acc[day] = { open: "09:00", close: "17:00", closed: false };
            return acc;
          }, {} as Record<string, BusinessHours>)
      );
    }, [initialData]);

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showErrors, setShowErrors] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const validate = () => {
      const newErrors: Record<string, string> = {};
      if (!name.trim()) newErrors.name = "Salon name is required";
      if (!streetNumber.trim())
        newErrors.streetNumber = "Street number required";
      if (!streetName.trim()) newErrors.streetName = "Street name required";
      if (!city.trim()) newErrors.city = "City is required";
      if (!province.trim()) newErrors.province = "Province is required";
      if (!postalCode.trim()) newErrors.postalCode = "Postal code required";
      if (!country.trim()) newErrors.country = "Country is required";

      setErrors(newErrors);
      setShowErrors(true);
      return Object.keys(newErrors).length === 0;
    };

    const getData = (): Omit<Salon, "salonId"> => ({
      name,
      address: {
        streetNumber,
        streetName,
        city,
        province,
        postalCode,
        country,
      },
      businessHours,
    });

    useImperativeHandle(ref, () => ({
      validate,
      getData,
    }));

    const handleBusinessHourChange = (
      day: string,
      field: "open" | "close" | "closed",
      value: string | boolean
    ) => {
      setBusinessHours((prev) => ({
        ...prev,
        [day]: {
          ...prev[day],
          [field]: value as any,
          ...(field === "closed" && value === true
            ? { open: "", close: "" }
            : field === "closed" && value === false
            ? { open: "09:00", close: "17:00" }
            : {}),
        },
      }));
    };

    const handleSubmit = async () => {
      if (!validate()) return;
      if (!onSubmit) return;
      try {
        setSubmitting(true);
        await onSubmit(getData());
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <Stack spacing={2} sx={{ maxWidth: 800, mx: "auto", mt: 4, px: 2 }}>
        <Typography variant="h5">Salon Details</Typography>

        <TextField
          label="Salon Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={showErrors && !!errors.name}
          helperText={showErrors && errors.name}
          fullWidth
        />

        <Box display="flex" gap={2} flexWrap="wrap">
          <TextField
            label="Street Number"
            value={streetNumber}
            onChange={(e) => setStreetNumber(e.target.value)}
            error={showErrors && !!errors.streetNumber}
            helperText={showErrors && errors.streetNumber}
            sx={{ flex: "1 1 160px" }}
          />
          <TextField
            label="Street Name"
            value={streetName}
            onChange={(e) => setStreetName(e.target.value)}
            error={showErrors && !!errors.streetName}
            helperText={showErrors && errors.streetName}
            sx={{ flex: "2 1 260px" }}
          />
        </Box>

        <Box display="flex" gap={2} flexWrap="wrap">
          <TextField
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            error={showErrors && !!errors.city}
            helperText={showErrors && errors.city}
            sx={{ flex: "1 1 200px" }}
          />
          <TextField
            label="Province"
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            error={showErrors && !!errors.province}
            helperText={showErrors && errors.province}
            sx={{ flex: "1 1 120px" }}
          />
          <TextField
            label="Postal Code"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
            error={showErrors && !!errors.postalCode}
            helperText={showErrors && errors.postalCode}
            sx={{ flex: "1 1 140px" }}
          />
          <TextField
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            error={showErrors && !!errors.country}
            helperText={showErrors && errors.country}
            sx={{ flex: "1 1 160px" }}
          />
        </Box>

        <Paper sx={{ p: 2, mt: 1 }}>
          <Typography variant="h6" gutterBottom>
            Business Hours
          </Typography>

          {daysOfWeek.map((day) => {
            const dayData = businessHours[day];
            return (
              <Box
                key={day}
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1fr 160px 160px 120px",
                  gap: 2,
                  alignItems: "center",
                  mb: 1,
                }}
              >
                <Typography>{day}</Typography>
                <TextField
                  type="time"
                  label="Open"
                  value={dayData.closed ? "" : dayData.open}
                  onChange={(e) =>
                    handleBusinessHourChange(day, "open", e.target.value)
                  }
                  InputLabelProps={{ shrink: true }}
                  disabled={dayData.closed}
                  size="small"
                />
                <TextField
                  type="time"
                  label="Close"
                  value={dayData.closed ? "" : dayData.close}
                  onChange={(e) =>
                    handleBusinessHourChange(day, "close", e.target.value)
                  }
                  InputLabelProps={{ shrink: true }}
                  disabled={dayData.closed}
                  size="small"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(dayData.closed)}
                      onChange={(e) =>
                        handleBusinessHourChange(
                          day,
                          "closed",
                          e.target.checked
                        )
                      }
                      color="primary"
                    />
                  }
                  label="Closed"
                />
              </Box>
            );
          })}
        </Paper>

        {/* ✅ Show Save button only if desired */}
        {showSaveButton && onSubmit && (
          <Box textAlign="right" mt={2}>
            <Button
              variant="contained"
              color="primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Save"}
            </Button>
          </Box>
        )}
      </Stack>
    );
  }
);

export default SalonForm;
