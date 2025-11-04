import React, { useEffect, useState, useMemo } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Select,
  Checkbox,
  ListItemText,
  Typography,
  Button,
  Box,
  CircularProgress,
  Alert,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import { getAllStaffMembers } from "../api/staffMemberApi";
import { getAllServices } from "../api/serviceApi";
import { createAppointment, updateAppointment } from "../api/appointmentApi";
import { getScheduleByStaffAndDate } from "../api/staffScheduleApi";
import { useNavigate } from "react-router-dom";

interface AddAppointmentDialogProps {
  salonId: string | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  editMode?: boolean;
  selectedAppointmentId?: string | null;
  initialForm?: {
    staffMemberId: string;
    services: string[];
    date: string;
    startTime: string;
    clientName: string;
    clientPhone: string;
  };
  redirectConfirmation?: Boolean;
}

const AddAppointmentDialog: React.FC<AddAppointmentDialogProps> = ({
  salonId,
  open,
  onClose,
  onSaved,
  editMode = false,
  selectedAppointmentId = null,
  initialForm,
  redirectConfirmation,
}) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    staffMemberId: "",
    services: [] as string[],
    date: "",
    startTime: "",
    clientName: "",
    clientPhone: "",
  });

  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  const [availableStaff, setAvailableStaff] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [creating, setCreating] = useState(false);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [error, setError] = useState("");
  const [availableSlots, setAvailableSlots] = useState<
    { start: string; end: string }[]
  >([]);

  // 🧮 Compute total based on selected services
  const totalPrice = useMemo(() => {
    const selected = services.filter((svc) =>
      form.services.includes(svc.serviceId)
    );
    return selected.reduce((sum, svc) => sum + (svc.price || 0), 0);
  }, [form.services, services]);

  // Reset or populate form
  useEffect(() => {
    if (open) {
      // reset error state when dialog opens
      setError("");
      setAvailableSlots([]);

      if (editMode && initialForm) {
        setForm(initialForm);
      } else {
        setForm({
          staffMemberId: "",
          services: [],
          date: "",
          startTime: "",
          clientName: "",
          clientPhone: "",
        });
      }
    }
  }, [open, editMode, initialForm]);

  // Load staff + services
  useEffect(() => {
    if (open && salonId) {
      Promise.all([getAllStaffMembers(salonId), getAllServices(salonId)])
        .then(([staffRes, serviceRes]) => {
          setStaffMembers(staffRes.data || []);
          setServices(serviceRes.data.services || []);
        })
        .catch(console.error);
    }
  }, [open, salonId]);

  // Fetch available staff on date change
  useEffect(() => {
    const fetchAvailableStaff = async () => {
      if (!salonId || !form.date) return;
      setLoadingStaff(true);

      try {
        const results = await Promise.allSettled(
          staffMembers
            .filter((s) => s.role !== "admin")
            .map((s) =>
              getScheduleByStaffAndDate(salonId, s.staffMemberId, form.date)
                .then((res) => {
                  const schedules = res.data?.schedules || [];
                  return { staff: s, schedules };
                })
                .catch(() => null)
            )
        );

        const available = results
          .map((r: any) => r.value)
          .filter((v: any) => v && v.schedules.length > 0)
          .map((v: any) => v.staff);

        // Keep current staff in edit mode
        if (
          editMode &&
          form.staffMemberId &&
          !available.find((s) => s.staffMemberId === form.staffMemberId)
        ) {
          const currentStaff = staffMembers.find(
            (s) => s.staffMemberId === form.staffMemberId
          );
          if (currentStaff) available.push(currentStaff);
        }

        setAvailableStaff(available);
      } catch (err) {
        console.error("Error fetching available staff:", err);
        setAvailableStaff([]);
      } finally {
        setLoadingStaff(false);
      }
    };

    fetchAvailableStaff();
  }, [form.date, salonId, staffMembers, editMode, form.staffMemberId]);

  const handleServicesChange = (e: SelectChangeEvent<string[]>) => {
    const value = e.target.value;
    setForm({
      ...form,
      services: typeof value === "string" ? value.split(",") : value,
    });
  };

  // 🧠 Handle save (create or update)
  const handleSave = async () => {
    if (!salonId) return;
    setCreating(true);
    setError("");
    setAvailableSlots([]);

    try {
      if (editMode && selectedAppointmentId) {
        await updateAppointment(salonId, selectedAppointmentId, {
          ...form,
          salonId,
        });
      } else {
        let response = await createAppointment(salonId, { ...form, salonId });
        const appointmentId = response.data?.appointment?.appointmentId;
        if (redirectConfirmation && appointmentId) {
          navigate(`/confirmation/${salonId}/${appointmentId}`);
        } else {
          await onSaved();
          onClose();
        }
      }

      await new Promise((r) => setTimeout(r, 300));
      await onSaved();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.error || "Failed to save appointment";
      const slots = err.response?.data?.availableSlots || [];
      setError(msg);
      setAvailableSlots(slots);
    } finally {
      setCreating(false);
    }
  };

  const formatCurrency = (amount: number) =>
    amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {editMode ? "Edit Appointment" : "Add New Appointment"}
      </DialogTitle>

      <DialogContent
        sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}
      >
        <TextField
          sx={{ mt: 2 }}
          label="Date"
          type="date"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          disabled={creating}
          InputLabelProps={{ shrink: true }}
          required
        />

        <TextField
          select
          label="Staff Member"
          value={form.staffMemberId}
          onChange={(e) => setForm({ ...form, staffMemberId: e.target.value })}
          disabled={creating || !form.date || loadingStaff}
          required
        >
          {!form.date ? (
            <MenuItem disabled>Select date first</MenuItem>
          ) : loadingStaff ? (
            <MenuItem disabled>
              <CircularProgress size={20} sx={{ mr: 1 }} /> Loading...
            </MenuItem>
          ) : availableStaff.length === 0 ? (
            <MenuItem disabled>No available staff for this date</MenuItem>
          ) : (
            availableStaff.map((s) => (
              <MenuItem key={s.staffMemberId} value={s.staffMemberId}>
                {s.name}
              </MenuItem>
            ))
          )}
        </TextField>

        <Select
          multiple
          value={form.services}
          onChange={handleServicesChange}
          displayEmpty
          renderValue={(selected) => {
            if ((selected as string[]).length === 0) {
              return (
                <Typography color="text.secondary">Select services</Typography>
              );
            }
            return (selected as string[])
              .map((sId) => services.find((svc) => svc.serviceId === sId)?.name)
              .join(", ");
          }}
        >
          {services.map((svc) => (
            <MenuItem key={svc.serviceId} value={svc.serviceId}>
              <Checkbox checked={form.services.indexOf(svc.serviceId) > -1} />
              <ListItemText
                primary={`${svc.name} (${formatCurrency(svc.price || 0)})`}
              />
            </MenuItem>
          ))}
        </Select>

        <Box sx={{ textAlign: "right", mt: 1 }}>
          <Typography variant="subtitle1" fontWeight={300}>
            Total: {formatCurrency(totalPrice)}
          </Typography>
        </Box>

        <TextField
          label="Start Time"
          type="time"
          value={form.startTime}
          onChange={(e) => setForm({ ...form, startTime: e.target.value })}
          disabled={creating}
          InputLabelProps={{ shrink: true }}
          required
        />

        <TextField
          label="Client Name"
          value={form.clientName}
          onChange={(e) => setForm({ ...form, clientName: e.target.value })}
          disabled={creating}
          required
        />

        <TextField
          label="Client Phone"
          value={form.clientPhone}
          onChange={(e) => setForm({ ...form, clientPhone: e.target.value })}
          disabled={creating}
          required
        />

        {error && (
          <Alert severity="error" sx={{ mt: 1 }}>
            {error}
            {availableSlots.length > 0 && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" fontWeight={500}>
                  Available slots:
                </Typography>
                {availableSlots.map((slot, i) => (
                  <Typography key={i} variant="body2">
                    {slot.start} – {slot.end}
                  </Typography>
                ))}
              </Box>
            )}
          </Alert>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={creating}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={creating}>
          {creating ? "Saving..." : editMode ? "Update" : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddAppointmentDialog;
