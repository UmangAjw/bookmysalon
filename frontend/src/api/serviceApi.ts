import axiosInstance from "./axiosInstance";
import type { ServiceInput } from "../types/service";

// Create a service under a specific salon
export const createService = (
  salonId: string,
  data: Omit<ServiceInput, "serviceId">
) => axiosInstance.post(`/api/service/${salonId}`, data);

// Get all services for a salon
export const getAllServices = (salonId: string) =>
  axiosInstance.get<{ services: ServiceInput[] }>(`/api/service/${salonId}`);

// Get a service by ID
export const getServiceById = (salonId: string, serviceId: string) =>
  axiosInstance.get<ServiceInput>(`/api/service/${salonId}/${serviceId}`);

// Update a service by ID
export const updateService = (
  salonId: string,
  serviceId: string,
  data: Partial<ServiceInput>
) => axiosInstance.put(`/api/service/${salonId}/${serviceId}`, data);

// Delete a service by ID
export const deleteService = (salonId: string, serviceId: string) =>
  axiosInstance.delete(`/api/service/${salonId}/${serviceId}`);
