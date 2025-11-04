import React, { useRef, useState } from "react";
import {
  Box,
  Button,
  Stepper,
  Step,
  StepLabel,
  Typography,
  CircularProgress,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import SalonForm from "../components/salonForm";
import type { SalonFormRef } from "../components/salonForm";
import { createSalon, updateSalon } from "../api/salonApi";
import { createStaffMember } from "../api/staffMemberApi";
import { getCurrentUser, fetchUserAttributes } from "aws-amplify/auth";

import { useSalon } from "../context/salonContext";
import ServiceManagement from "./serviceManagement";
import StaffManagement from "./staffManagement";
import type { Role } from "../types/staffMember";

const steps = ["Salon details", "Services", "Staff"];

const OnboardingPage: React.FC = () => {
  const salonFormRef = useRef<SalonFormRef | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const { salonId, salon, setSalonId } = useSalon();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // --- Add admin as staff in the salon ---
  const addAdminAsStaffMember = async (salonId: string) => {
    try {
      const user = await getCurrentUser();
      const attributes = await fetchUserAttributes();

      const email = user?.signInDetails?.loginId;
      const name = attributes?.name;
      const cell = attributes?.["custom:cell"];
      const role = "admin" as Role;

      if (!email) {
        console.warn("Skipping staff member creation — user email missing");
        return;
      }

      const staffData = {
        name: name || "Admin",
        email,
        role,
        cell: cell || "",
        salonId,
      };

      await createStaffMember(salonId, staffData);
      console.log("✅ Admin added to salon as staff member");
    } catch (err) {
      console.error("Failed to add admin as staff member:", err);
    }
  };

  const handleNext = async () => {
    setError(null);

    // Step 0 -> Salon form
    if (activeStep === 0) {
      const ref = salonFormRef.current;
      if (!ref) {
        setError("Form not ready, please retry.");
        return;
      }

      const valid = ref.validate();
      if (!valid) return;

      const salonData = ref.getData();
      if (!salonData) {
        setError("Unexpected: salon data missing.");
        return;
      }

      setLoading(true);
      try {
        let id = salonId;
        if (!salonId) {
          // --- Create new salon ---
          const resp = await createSalon(salonData);
          id = resp.data?.salonId;
          if (id) {
            setSalonId(id);
            await addAdminAsStaffMember(id);
          }
        } else {
          // --- Update existing salon ---
          await updateSalon(salonId, salonData);
        }

        setActiveStep((s) => s + 1);
      } catch (err: any) {
        console.error("Failed to save salon:", err);
        setError(
          err?.response?.data?.error || err?.message || "Failed to save salon"
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    setActiveStep((s) => s + 1);
  };

  const handleBack = () => setActiveStep((s) => Math.max(0, s - 1));
  const handleFinish = () => navigate("/dashboard");

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto", mt: 4 }}>
      <Typography variant="h4" mb={2}>
        Onboarding
      </Typography>

      <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
        {steps.map((s) => (
          <Step key={s}>
            <StepLabel>{s}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {/* Step content */}
      {activeStep === 0 && (
        <SalonForm
          ref={salonFormRef}
          showSaveButton={false}
          initialData={salon || undefined}
        />
      )}
      {activeStep === 1 && <ServiceManagement />}
      {activeStep === 2 && <StaffManagement />}

      {error && (
        <Typography color="error" sx={{ mt: 2 }}>
          {error}
        </Typography>
      )}

      <Box
        sx={{ display: "flex", justifyContent: "space-between", gap: 1, mt: 3 }}
      >
        <Button disabled={activeStep === 0 || loading} onClick={handleBack}>
          Back
        </Button>

        {activeStep < steps.length - 1 ? (
          <Button variant="contained" onClick={handleNext} disabled={loading}>
            {loading ? <CircularProgress size={20} /> : "Next"}
          </Button>
        ) : (
          <Button variant="contained" onClick={handleFinish}>
            Finish
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default OnboardingPage;
