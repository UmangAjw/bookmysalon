import React, { useEffect, useState } from "react";
import { Grid, Box, Skeleton } from "@mui/material";
import { useSalon } from "../context/salonContext";
import {
  getAllStaffMembers,
  createStaffMember,
  updateStaffMember,
  deleteStaffMember,
} from "../api/staffMemberApi";

import StaffSection from "../components/dashboard/staffMemberSection";
import StaffDialog from "../components/dashboard/staffMemberDialog";
import ConfirmDeleteDialog from "../components/dashboard/confirmDeleteDialog";
import { getCurrentUser } from "aws-amplify/auth";

import type { StaffMemberInput } from "../types/staffMember";

const StaffManagement: React.FC = () => {
  const { salonId } = useSalon();
  const [staff, setStaff] = useState<StaffMemberInput[] | null>(null); // null while loading
  const [staffDialog, setStaffDialog] = useState({
    open: false,
    staff: null as StaffMemberInput | null,
  });
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    message: string;
    onConfirm?: () => Promise<void>;
  }>({
    open: false,
    message: "",
    onConfirm: undefined,
  });
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!salonId) return;
    (async () => {
      const res = await getAllStaffMembers(salonId);
      setStaff(res.data || []);
    })();
  }, [salonId]);

  useEffect(() => {
    (async () => {
      try {
        const user = await getCurrentUser();
        setCurrentUserEmail(user.signInDetails?.loginId || null);
      } catch (err) {
        console.error("Failed to fetch current user:", err);
      }
    })();
  }, []);

  const refreshStaff = async () => {
    if (salonId) {
      const res = await getAllStaffMembers(salonId);
      setStaff(res.data || []);
    }
  };

  const handleSaveStaff = async (
    data: Omit<StaffMemberInput, "salonId" | "staffMemberId">,
    staffMemberId?: string
  ) => {
    if (!salonId) return;
    console.log(staffMemberId);
    if (staffMemberId) {
      await updateStaffMember(salonId, staffMemberId, data);
    } else {
      await createStaffMember(salonId, data);
    }
    await refreshStaff();
    setStaffDialog({ open: false, staff: null });
  };

  const handleDeleteStaff = (staffMemberId: string) =>
    setConfirmDialog({
      open: true,
      message: "Are you sure you want to delete this staff member?",
      onConfirm: async () => {
        if (salonId) {
          await deleteStaffMember(salonId, staffMemberId);
          await refreshStaff();
        }
        setConfirmDialog({ open: false, message: "", onConfirm: undefined });
      },
    });

  return (
    <Grid
      container
      spacing={3}
      direction="column"
      sx={{ maxWidth: 900, mx: "auto", mt: 4 }}
    >
      {staff ? (
        <StaffSection
          staff={staff}
          currentUserEmail={currentUserEmail}
          onEdit={(s) => setStaffDialog({ open: true, staff: s })}
          onAdd={() => setStaffDialog({ open: true, staff: null })}
          onDelete={handleDeleteStaff}
        />
      ) : (
        // Skeleton Loader
        <>
          {[...Array(1)].map((_, idx) => (
            <Box
              key={idx}
              sx={{
                p: 2,
                mb: 2,
                borderRadius: 2,
                bgcolor: "background.paper",
                boxShadow: 1,
              }}
            >
              {/* Name */}
              <Skeleton
                variant="text"
                height={30}
                width="40%"
                animation="wave"
                sx={{ mb: 1 }}
              />
              {/* Role */}
              <Skeleton
                variant="text"
                height={20}
                width="30%"
                animation="wave"
                sx={{ mb: 1 }}
              />
              {/* Contact Info */}
              <Skeleton
                variant="text"
                height={20}
                width="60%"
                animation="wave"
                sx={{ mb: 2 }}
              />
              {/* Action buttons */}
              <Skeleton
                variant="rectangular"
                height={36}
                width={100}
                animation="wave"
                sx={{ mr: 1, display: "inline-block" }}
              />
              <Skeleton
                variant="rectangular"
                height={36}
                width={100}
                animation="wave"
                sx={{ display: "inline-block" }}
              />
            </Box>
          ))}
        </>
      )}

      <StaffDialog
        open={staffDialog.open}
        staff={staffDialog.staff}
        onClose={() => setStaffDialog({ open: false, staff: null })}
        onSave={handleSaveStaff}
      />

      <ConfirmDeleteDialog
        open={confirmDialog.open}
        message={confirmDialog.message}
        onClose={() =>
          setConfirmDialog({ open: false, message: "", onConfirm: undefined })
        }
        onConfirm={confirmDialog.onConfirm}
      />
    </Grid>
  );
};

export default StaffManagement;
