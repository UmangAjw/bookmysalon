import axiosInstance from "./axiosInstance";
import type { Salon } from "../types/salon";

// Create a new salon
export const createSalon = (data: Omit<Salon, "salonId">) =>
  axiosInstance.post("/api/salon", data);

// Get all salons
export const getAllSalons = () => axiosInstance.get<Salon[]>("/api/salon");

// Get a single salon by ID
export const getSalonById = (id: string) =>
  axiosInstance.get<Salon>(`/api/salon/${id}`);

// Update a salon by ID
export const updateSalon = (id: string, data: Partial<Salon>) =>
  axiosInstance.put(`/api/salon/${id}`, data);

// Delete a salon by ID
export const deleteSalon = (id: string) =>
  axiosInstance.delete(`/api/salon/${id}`);
