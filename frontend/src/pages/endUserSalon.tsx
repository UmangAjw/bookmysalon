import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Container,
  Card,
  CardContent,
  Divider,
  Skeleton,
} from "@mui/material";
import { useParams } from "react-router-dom";

import { getSalonById } from "../api/salonApi";
import { getAllServices } from "../api/serviceApi";
import { getAllStaffMembers } from "../api/staffMemberApi";

import type { Salon } from "../types/salon";
import type { ServiceInput } from "../types/service";
import type { StaffMemberInput } from "../types/staffMember";
import AddAppointmentDialog from "../components/addAppointmentDialog";
import { Button } from "@mui/material";

// Use the same gradient palette for consistent mapping
const gradients = [
  "linear-gradient(135deg, rgba(255,99,71,0.7), rgba(255,218,185,0.7))",
  "linear-gradient(135deg, rgba(255,140,0,0.7), rgba(255,215,0,0.7))",
  "linear-gradient(135deg, rgba(255,20,147,0.7), rgba(255,182,193,0.7))",
  "linear-gradient(135deg, rgba(186,85,211,0.7), rgba(221,160,221,0.7))",
  "linear-gradient(135deg, rgba(0,191,255,0.7), rgba(135,206,250,0.7))",
  "linear-gradient(135deg, rgba(34,139,34,0.7), rgba(144,238,144,0.7))",
  "linear-gradient(135deg, rgba(255,105,180,0.7), rgba(255,240,245,0.7))",
  "linear-gradient(135deg, rgba(255,69,0,0.7), rgba(255,215,180,0.7))",
  "linear-gradient(135deg, rgba(70,130,180,0.7), rgba(176,224,230,0.7))",
  "linear-gradient(135deg, rgba(106,90,205,0.7), rgba(173,216,230,0.7))",
  "linear-gradient(135deg, rgba(199,21,133,0.7), rgba(255,160,122,0.7))",
  "linear-gradient(135deg, rgba(60,179,113,0.7), rgba(152,251,152,0.7))",
  "linear-gradient(135deg, rgba(255,215,0,0.7), rgba(255,250,205,0.7))",
  "linear-gradient(135deg, rgba(123,104,238,0.7), rgba(218,112,214,0.7))",
  "linear-gradient(135deg, rgba(0,128,128,0.7), rgba(175,238,238,0.7))",
  "linear-gradient(135deg, rgba(255,165,0,0.7), rgba(255,239,130,0.7))",
  "linear-gradient(135deg, rgba(46,139,87,0.7), rgba(102,205,170,0.7))",
  "linear-gradient(135deg, rgba(138,43,226,0.7), rgba(221,160,221,0.7))",
  "linear-gradient(135deg, rgba(210,105,30,0.7), rgba(244,164,96,0.7))",
  "linear-gradient(135deg, rgba(75,0,130,0.7), rgba(186,85,211,0.7))",
];

function getGradientForSalon(seed: string | number) {
  const MAX_INDEX = 19;
  const str = seed.toString();
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 9973;
  }
  const index = hash % (MAX_INDEX + 1);
  return gradients[index];
}

const EndUserSalon: React.FC = () => {
  const { salonId } = useParams<{ salonId: string }>();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [services, setServices] = useState<ServiceInput[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMemberInput[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    async function fetchSalonDetails() {
      try {
        if (!salonId) return;
        setLoading(true);

        const [salonRes, servicesRes, staffRes] = await Promise.all([
          getSalonById(salonId),
          getAllServices(salonId),
          getAllStaffMembers(salonId),
        ]);

        setSalon(salonRes.data);
        setServices(servicesRes.data.services || []);
        setStaffMembers(
          staffRes.data.filter(
            (staff: StaffMemberInput) => staff.role === "staff"
          )
        );
      } catch (error) {
        console.error("Error fetching salon details:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSalonDetails();
  }, [salonId]);

  if (loading || !salon) {
    return (
      <Container sx={{ py: 6 }}>
        <Skeleton
          variant="rectangular"
          height={300}
          sx={{ mb: 4, borderRadius: 3 }}
        />
        <Skeleton variant="text" width="60%" height={40} />
        <Skeleton variant="text" width="40%" />
        <Skeleton
          variant="rectangular"
          height={120}
          sx={{ mt: 3, borderRadius: 2 }}
        />
        <Skeleton
          variant="rectangular"
          height={120}
          sx={{ mt: 2, borderRadius: 2 }}
        />
      </Container>
    );
  }

  const gradient = getGradientForSalon(salon.salonId);

  // Properly ordered days for business hours
  const dayOrder = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  return (
    <>
      <Box>
        {/* --- Hero Section --- */}
        <Box
          sx={{
            position: "relative",
            height: 280,
            background: gradient,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: { xs: 3, md: 8 },
            color: "#fff",
            flexWrap: "wrap",
          }}
        >
          {/* Left section — logo and info */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 3,
              flexWrap: { xs: "wrap", sm: "nowrap" },
            }}
          >
            {/* Salon Logo */}
            <Box
              sx={{
                width: 140,
                height: 140,
                borderRadius: 3,
                overflow: "hidden",
                boxShadow: "0 0 15px rgba(0,0,0,0.4)",
                flexShrink: 0,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                "& img": {
                  width: "100%",
                  height: "100%",
                  borderRadius: 2,
                  objectFit: "cover",
                },
              }}
            >
              <img src="/assets/salon-objects.jpg" alt={salon.name} />
            </Box>

            {/* Salon Info */}
            <Box sx={{ color: "#fff" }}>
              <Typography variant="h4" fontWeight={700}>
                {salon.name}
              </Typography>
              <Typography variant="body1" color="rgba(255,255,255,0.9)">
                {salon.address.streetNumber} {salon.address.streetName}
                {salon.address.unit && `, ${salon.address.unit}`},{" "}
                {salon.address.city}, {salon.address.province},{" "}
                {salon.address.country} - {salon.address.postalCode}
              </Typography>
            </Box>
          </Box>

          {/* --- Right side: Book Appointment button --- */}
          <Button
            variant="contained"
            color="secondary"
            sx={{
              backgroundColor: "#fff",
              color: "#333",
              fontWeight: 600,
              px: 3,
              py: 1,
              borderRadius: "8px",
              textTransform: "none",
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
              "&:hover": {
                backgroundColor: "#f2f2f2",
              },
            }}
            onClick={() => setDialogOpen(true)}
          >
            Book Appointment
          </Button>
        </Box>

        {/* --- Main Content --- */}
        <Container sx={{ py: 6 }}>
          {/* Business Hours */}
          <Card
            sx={{
              mb: 4,
              borderRadius: 3,
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}
          >
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Business Hours
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Box>
                {dayOrder.map((day) => {
                  const hours = salon.businessHours[day];
                  return (
                    <Box
                      key={day}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 0.5,
                        color: hours?.closed
                          ? "text.secondary"
                          : "text.primary",
                      }}
                    >
                      <Typography
                        variant="body1"
                        sx={{ textTransform: "capitalize", fontWeight: 500 }}
                      >
                        {day}
                      </Typography>
                      <Typography variant="body2">
                        {hours?.closed
                          ? "Closed"
                          : `${hours?.open || "--"} – ${hours?.close || "--"}`}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </CardContent>
          </Card>

          {/* Services */}
          <Card
            sx={{
              mb: 4,
              borderRadius: 3,
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
            }}
          >
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Services
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {services.length === 0 ? (
                <Typography color="text.secondary">
                  No services listed.
                </Typography>
              ) : (
                services.map((service) => (
                  <Box
                    key={service.name}
                    sx={{
                      mb: 1.5,
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography variant="subtitle1" fontWeight={600}>
                      {service.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {service.duration} mins • ${service.price.toFixed(2)}
                    </Typography>
                  </Box>
                ))
              )}
            </CardContent>
          </Card>

          {/* Staff Members */}
          <Card
            sx={{ borderRadius: 3, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}
          >
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Our Team
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {staffMembers.length === 0 ? (
                <Typography color="text.secondary">No staff listed.</Typography>
              ) : (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                  {staffMembers.map((staff) => (
                    <Box
                      key={staff.staffMemberId}
                      sx={{
                        px: 2,
                        py: 1,
                        borderRadius: "20px",
                        backgroundColor: "#f5f5f5",
                        fontWeight: 500,
                      }}
                    >
                      {staff.name}
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Container>
      </Box>
      {/* Add Appointment Dialog */}
      <AddAppointmentDialog
        salonId={salon.salonId}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        redirectConfirmation={true}
        onSaved={async () => {
          // optional: reload services or data if needed
        }}
      />
    </>
  );
};

export default EndUserSalon;
