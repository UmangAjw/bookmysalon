import React, { useEffect, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import {
  Container,
  Typography,
  Button,
  Divider,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Skeleton,
  Box,
} from "@mui/material";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import type {} from "@mui/x-date-pickers/AdapterDayjs";

import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";

import { useSalon } from "../context/salonContext";
import {
  getAppointmentsBySalonIdAndDate,
  deleteAppointment,
} from "../api/appointmentApi";
import { getAllStaffMembers } from "../api/staffMemberApi";
import { getAllServices } from "../api/serviceApi";
import AddAppointmentDialog from "../components/addAppointmentDialog";

interface Appointment {
  appointmentId: string;
  salonId: string;
  staffMemberId: string;
  services: string[];
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: string;
  clientName: string;
  clientPhone: string;
}

interface EnrichedAppointment extends Appointment {
  staffName: string;
  serviceNames: string[];
}

const AppointmentsPage: React.FC = () => {
  const { salonId } = useSalon();
  const [appointments, setAppointments] = useState<EnrichedAppointment[]>([]);
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [loading, setLoading] = useState(true);

  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<
    string | null
  >(null);
  const [form, setForm] = useState({
    staffMemberId: "",
    services: [] as string[],
    date: dayjs().format("YYYY-MM-DD"),
    startTime: "",
    clientName: "",
    clientPhone: "",
  });

  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    appointment?: EnrichedAppointment;
  }>({ open: false });

  // --- Fetch appointments for selected date ---
  const fetchAppointments = async () => {
    if (!salonId) return;
    setLoading(true);

    try {
      // Fetch appointments + reference data in parallel
      const [apptRes, staffRes, serviceRes] = await Promise.all([
        getAppointmentsBySalonIdAndDate(
          salonId,
          selectedDate.format("YYYY-MM-DD")
        ),
        getAllStaffMembers(salonId),
        getAllServices(salonId),
      ]);

      const data: Appointment[] = apptRes.data.appointments || [];
      const staffMap = new Map(
        (staffRes.data || []).map((s: any) => [s.staffMemberId, s.name])
      );
      const serviceMap = new Map(
        (serviceRes.data?.services || []).map((s: any) => [s.serviceId, s.name])
      );

      const enriched: EnrichedAppointment[] = data.map((a) => ({
        ...a,
        staffName: staffMap.get(a.staffMemberId) || "Unknown Staff",
        serviceNames: a.services
          .map((id) => serviceMap.get(id) || "Unknown Service")
          .filter(Boolean),
      }));

      setAppointments(
        enriched.sort(
          (a, b) =>
            dayjs(a.startTime, "HH:mm").valueOf() -
            dayjs(b.startTime, "HH:mm").valueOf()
        )
      );
    } catch (err) {
      console.error("Error fetching appointments:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [selectedDate]);

  const handleDeleteClick = (appointment: EnrichedAppointment) => {
    setDeleteConfirm({ open: true, appointment });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.appointment) return;
    try {
      await deleteAppointment(
        deleteConfirm.appointment.salonId,
        deleteConfirm.appointment.appointmentId
      );
      await fetchAppointments();
    } catch (err) {
      console.error("Error deleting appointment:", err);
    } finally {
      setDeleteConfirm({ open: false });
    }
  };

  const handleAddAppointment = () => {
    setForm({
      staffMemberId: "",
      services: [],
      date: selectedDate.format("YYYY-MM-DD"),
      startTime: "",
      clientName: "",
      clientPhone: "",
    });
    setEditMode(false);
    setSelectedAppointmentId(null);
    setOpenDialog(true);
  };

  const handleEditAppointment = (a: EnrichedAppointment) => {
    setEditMode(true);
    setSelectedAppointmentId(a.appointmentId);
    setForm({
      staffMemberId: a.staffMemberId,
      services: a.services,
      date: a.date,
      startTime: a.startTime,
      clientName: a.clientName,
      clientPhone: a.clientPhone,
    });
    setOpenDialog(true);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Container sx={{ py: 4 }}>
        {/* Header */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
          flexWrap="wrap"
          gap={2}
        >
          <Typography variant="h5" fontWeight="bold">
            Appointments – {selectedDate.format("dddd, MMM D, YYYY")}
          </Typography>

          <Box display="flex" alignItems="center" gap={2}>
            <DatePicker
              label="Select Date"
              value={selectedDate}
              onChange={(newValue) => {
                if (newValue) {
                  let finalValue: Dayjs;

                  if (newValue instanceof Date) {
                    finalValue = dayjs(newValue);
                  } else {
                    finalValue = newValue as Dayjs;
                  }

                  setSelectedDate(finalValue);
                }
              }}
              slotProps={{
                textField: { size: "small" },
              }}
            />
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddAppointment}
            >
              Add Appointment
            </Button>
          </Box>
        </Box>

        {/* Loading skeleton */}
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} sx={{ mb: 2, p: 2 }}>
              <Skeleton variant="text" width="40%" height={28} />
              <Skeleton variant="text" width="60%" />
              <Skeleton variant="text" width="50%" />
            </Card>
          ))
        ) : appointments.length === 0 ? (
          <Typography color="text.secondary" align="center" sx={{ mt: 5 }}>
            No appointments for this day.
          </Typography>
        ) : (
          appointments.map((a) => (
            <Card
              key={a.appointmentId}
              sx={{
                mb: 2,
                borderLeft: "4px solid #1976d2",
                borderRadius: "8px",
                boxShadow: 2,
              }}
            >
              <CardContent>
                <Typography variant="subtitle1" fontWeight="bold">
                  {a.clientName} ({a.clientPhone})
                </Typography>
                <Typography>
                  <strong>Staff:</strong> {a.staffName}
                </Typography>
                <Typography>
                  <strong>Services:</strong> {a.serviceNames.join(", ")}
                </Typography>
                <Typography>
                  <strong>Time:</strong> {a.startTime} – {a.endTime}
                </Typography>
                <Typography>
                  <strong>Total:</strong> ${a.totalPrice}
                </Typography>
              </CardContent>
              <Divider />
              <CardActions sx={{ justifyContent: "flex-end" }}>
                <Tooltip title="Edit">
                  <IconButton onClick={() => handleEditAppointment(a)}>
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton
                    color="error"
                    onClick={() => handleDeleteClick(a)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </Tooltip>
              </CardActions>
            </Card>
          ))
        )}

        {/* Add/Edit Dialog */}
        <AddAppointmentDialog
          salonId={salonId}
          open={openDialog}
          onClose={() => setOpenDialog(false)}
          onSaved={fetchAppointments}
          editMode={editMode}
          selectedAppointmentId={selectedAppointmentId}
          initialForm={form}
        />

        {/* Delete Confirm */}
        <Dialog
          open={deleteConfirm.open}
          onClose={() => setDeleteConfirm({ open: false })}
        >
          <DialogTitle>Delete Appointment</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete the appointment for{" "}
              <strong>{deleteConfirm.appointment?.clientName}</strong>?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteConfirm({ open: false })}>
              Cancel
            </Button>
            <Button color="error" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </LocalizationProvider>
  );
};

export default AppointmentsPage;
