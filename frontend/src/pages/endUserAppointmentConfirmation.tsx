import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Container,
  Card,
  CardContent,
  Divider,
  Button,
  CircularProgress,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import { getAppointmentById } from "../api/appointmentApi";
import { getAllStaffMembers } from "../api/staffMemberApi";
import type { StaffMemberInput } from "../types/staffMember";

interface Appointment {
  salonId: string;
  appointmentId: string;
  staffMemberId: string;
  services: string[];
  date: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  totalPrice: number;
  createdAt: string;
}

const EndUserAppointmentConfirmation: React.FC = () => {
  const { salonId } = useParams<{ salonId: string }>();
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState<StaffMemberInput[]>([]);

  useEffect(() => {
    async function fetchAppointmentAndAdmins() {
      try {
        if (!salonId || !appointmentId) return;

        // Fetch appointment and admins concurrently
        const [appointmentRes, staffRes] = await Promise.all([
          getAppointmentById(salonId, appointmentId),
          getAllStaffMembers(salonId),
        ]);

        setAppointment(appointmentRes.data.appointment || appointmentRes.data);

        const adminList = staffRes.data.filter(
          (staff: StaffMemberInput) => staff.role === "admin"
        );
        setAdmins(adminList);
      } catch (err) {
        console.error("Error fetching appointment or staff:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchAppointmentAndAdmins();
  }, [salonId, appointmentId]);

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <Container sx={{ py: 8, textAlign: "center" }}>
        <CircularProgress />
        <Typography variant="body2" sx={{ mt: 2 }}>
          Loading your appointment details...
        </Typography>
      </Container>
    );
  }

  if (!appointment) {
    return (
      <Container sx={{ py: 8, textAlign: "center" }}>
        <Typography variant="h6" color="error">
          Appointment not found.
        </Typography>
        <Button
          variant="contained"
          sx={{ mt: 3 }}
          onClick={() => navigate("/salons")}
        >
          Browse Salons
        </Button>
      </Container>
    );
  }

  return (
    <Container sx={{ py: 8 }}>
      <Card
        sx={{
          borderRadius: 3,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
          p: 4,
          maxWidth: 600,
          mx: "auto",
          textAlign: "center",
        }}
      >
        <Typography variant="h5" fontWeight={400} gutterBottom>
          Appointment Confirmed!
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Thank you, {appointment.clientName}! Your appointment has been booked
          successfully.
        </Typography>

        <Divider sx={{ mb: 3 }} />

        <CardContent>
          <Typography variant="body1" sx={{ mb: 1 }}>
            <strong>Date:</strong> {appointment.date}
          </Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>
            <strong>Time:</strong> {appointment.startTime} –{" "}
            {appointment.endTime}
          </Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>
            <strong>Phone:</strong> {appointment.clientPhone}
          </Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>
            <strong>Total Price:</strong> ${appointment.totalPrice}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Confirmation ID: {appointment.appointmentId}
          </Typography>
        </CardContent>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
          <Button variant="contained" color="primary" onClick={handlePrint}>
            Print Receipt
          </Button>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => navigate("/salons")}
          >
            Browse Salons
          </Button>
        </Box>
      </Card>

      {/* Contact Salon Admins */}
      {admins.length > 0 && (
        <Box
          sx={{
            mt: 4,
            maxWidth: 600,
            mx: "auto",
            p: 2,
            backgroundColor: "#f9f9f9",
            borderRadius: 2,
            border: "1px solid #e0e0e0",
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              fontStyle: "italic",
              color: "text.secondary",
              textAlign: "center",
              fontSize: "0.9rem",
            }}
          >
            For any changes or cancellations, please contact the Salon Admin(s):
          </Typography>

          <Box sx={{ mt: 1, textAlign: "center" }}>
            {admins.map((admin) => (
              <Typography
                key={admin.staffMemberId}
                variant="body2"
                sx={{ color: "text.primary" }}
              >
                {admin.name} — {admin.cell} — {admin.email}
              </Typography>
            ))}
          </Box>
        </Box>
      )}
    </Container>
  );
};

export default EndUserAppointmentConfirmation;
