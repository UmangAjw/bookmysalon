import React, { useEffect, useState } from "react";
import { Grid, Box, Skeleton } from "@mui/material";
import { useSalon } from "../context/salonContext";
import {
  getAllServices,
  createService,
  updateService,
  deleteService,
} from "../api/serviceApi";
import ServiceSection from "../components/dashboard/serviceSection";
import ServiceDialog from "../components/dashboard/serviceDialog";
import ConfirmDeleteDialog from "../components/dashboard/confirmDeleteDialog";
import type { ServiceInput } from "../types/service";

const ServiceManagement: React.FC = () => {
  const { salonId } = useSalon();
  const [services, setServices] = useState<ServiceInput[] | null>(null); // null while loading
  const [serviceDialog, setServiceDialog] = useState({
    open: false,
    service: null as ServiceInput | null,
  });
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    message: "",
    onConfirm: async () => {},
  });

  useEffect(() => {
    if (!salonId) return;
    (async () => {
      const res = await getAllServices(salonId);
      setServices(res.data.services || []);
    })();
  }, [salonId]);

  const refreshServices = async () => {
    if (salonId) {
      const res = await getAllServices(salonId);
      setServices(res.data.services || []);
    }
  };

  const handleSaveService = async (
    data: Omit<ServiceInput, "salonId" | "serviceId">,
    serviceId?: string
  ) => {
    if (!salonId) return;

    if (serviceId) {
      await updateService(salonId, serviceId, data);
    } else {
      await createService(salonId, { ...data, salonId });
    }

    await refreshServices();
    setServiceDialog({ open: false, service: null });
  };

  const handleDeleteService = (serviceId: string) =>
    setConfirmDialog({
      open: true,
      message: "Are you sure you want to delete this service?",
      onConfirm: async () => {
        if (salonId) {
          await deleteService(salonId, serviceId);
          await refreshServices();
        }
        setConfirmDialog({
          open: false,
          message: "",
          onConfirm: async () => {},
        });
      },
    });

  return (
    <Grid
      container
      spacing={3}
      direction="column"
      sx={{ maxWidth: 900, mx: "auto", mt: 4 }}
    >
      {services ? (
        <ServiceSection
          services={services}
          onEdit={(s) => setServiceDialog({ open: true, service: s })}
          onAdd={() => setServiceDialog({ open: true, service: null })}
          onDelete={handleDeleteService}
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
              {/* Service name */}
              <Skeleton
                variant="text"
                height={30}
                width="40%"
                animation="wave"
                sx={{ mb: 1 }}
              />
              {/* Description */}
              <Skeleton
                variant="text"
                height={20}
                width="80%"
                animation="wave"
                sx={{ mb: 1 }}
              />
              {/* Price */}
              <Skeleton
                variant="text"
                height={20}
                width="20%"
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

      <ServiceDialog
        open={serviceDialog.open}
        service={serviceDialog.service}
        onClose={() => setServiceDialog({ open: false, service: null })}
        onSave={handleSaveService}
      />

      <ConfirmDeleteDialog
        open={confirmDialog.open}
        message={confirmDialog.message}
        onClose={() =>
          setConfirmDialog({
            open: false,
            message: "",
            onConfirm: async () => {},
          })
        }
        onConfirm={confirmDialog.onConfirm}
      />
    </Grid>
  );
};

export default ServiceManagement;
