import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  MenuItem,
  Box,
  CircularProgress,
  Typography,
} from "@mui/material";
import type { StaffMemberInput } from "../../types/staffMember";

interface StaffMemberDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<StaffMemberInput, "salonId" | "staffMemberId">,
    staffMemberId?: string
  ) => Promise<void>; // now expects async
  staff?: StaffMemberInput | null;
}

const StaffMemberDialog: React.FC<StaffMemberDialogProps> = ({
  open,
  onClose,
  onSave,
  staff,
}) => {
  const [formData, setFormData] = useState<
    Omit<StaffMemberInput, "salonId" | "staffMemberId">
  >({
    name: "",
    email: "",
    cell: "",
    role: "staff",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Populate form when editing
  useEffect(() => {
    if (staff) {
      setFormData({
        name: staff.name,
        email: staff.email,
        cell: staff.cell,
        role: staff.role,
      });
    } else {
      setFormData({
        name: "",
        email: "",
        cell: "",
        role: "staff",
      });
    }
    setError(null); // reset previous errors
  }, [staff, open]);

  const handleChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]:
        field === "role" ? (value as "admin" | "manager" | "staff") : value,
    }));
  };

  const handleSubmit = async () => {
    // minimal frontend validation
    if (!formData.name || !formData.email || !formData.cell) {
      setError("Name, Email, and Cell are required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (staff && staff.staffMemberId) {
        await onSave(formData, staff.staffMemberId);
      } else {
        await onSave(formData);
      }

      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {staff ? "Edit Staff Member" : "Add Staff Member"}
      </DialogTitle>

      <DialogContent>
        <Box display="flex" flexDirection="column" gap={2} mt={1}>
          <TextField
            label="Name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            fullWidth
            disabled={loading} // lock input while loading
          />
          <TextField
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
            fullWidth
            disabled={loading}
          />
          <TextField
            label="Cell"
            value={formData.cell}
            onChange={(e) => handleChange("cell", e.target.value)}
            placeholder="+14165551234"
            fullWidth
            disabled={loading}
          />
          <TextField
            select
            label="Role"
            value={formData.role}
            onChange={(e) =>
              handleChange(
                "role",
                e.target.value as "admin" | "manager" | "staff"
              )
            }
            fullWidth
            disabled={loading}
          >
            <MenuItem value="admin">Admin</MenuItem>
            <MenuItem value="manager">Manager</MenuItem>
            <MenuItem value="staff">Staff</MenuItem>
          </TextField>

          {/* Global error message below all fields */}
          {error && (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              {error}
            </Typography>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={18} /> : null}
        >
          {staff ? "Save Changes" : "Add Staff"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default StaffMemberDialog;
