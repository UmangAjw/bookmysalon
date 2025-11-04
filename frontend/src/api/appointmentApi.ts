import axiosInstance from "./axiosInstance";
import type { Appointment } from "../types/appointment";

// ---------- GET all appointments ----------
export const getAllAppointments = async (
  salonId: string,
  params?: { date?: string; staffMemberId?: string }
) => {
  try {
    const res = await axiosInstance.get(`/api/appointment/${salonId}`, {
      params,
    });
    return res;
  } catch (err: any) {
    console.error("Failed to fetch appointments:", err);
    throw err;
  }
};

// ---------- GET appointments by salonId and date ----------
export const getAppointmentsBySalonIdAndDate = async (
  salonId: string,
  date: string
) => {
  try {
    const res = await axiosInstance.get(`/api/appointment/${salonId}`, {
      params: { date },
    });
    return res;
  } catch (err: any) {
    console.error("Failed to fetch appointments by date:", err);
    throw err;
  }
};

// ---------- GET single appointment ----------
export const getAppointmentById = async (
  salonId: string,
  appointmentId: string
) => {
  try {
    const res = await axiosInstance.get(
      `/api/appointment/${salonId}/${appointmentId}`
    );
    return res;
  } catch (err: any) {
    console.error("Failed to fetch appointment:", err);
    throw err;
  }
};

// ---------- CREATE appointment ----------
export const createAppointment = async (
  salonId: string,
  data: Omit<
    Appointment,
    "appointmentId" | "createdAt" | "updatedAt" | "endTime"
  >
) => {
  try {
    if (!("totalPrice" in data)) {
      console.warn("⚠️ totalPrice missing in appointment payload");
    }

    const res = await axiosInstance.post(`/api/appointment/${salonId}`, data);
    return res;
  } catch (err: any) {
    console.error("Failed to create appointment:", err);
    throw err;
  }
};

// ---------- UPDATE appointment ----------
export const updateAppointment = async (
  salonId: string,
  appointmentId: string,
  data: Partial<Appointment>
) => {
  try {
    const res = await axiosInstance.put(
      `/api/appointment/${salonId}/${appointmentId}`,
      data
    );
    return res;
  } catch (err: any) {
    console.error("Failed to update appointment:", err);
    throw err;
  }
};

// ---------- DELETE appointment ----------
export const deleteAppointment = async (
  salonId: string,
  appointmentId: string
) => {
  try {
    const res = await axiosInstance.delete(
      `/api/appointment/${salonId}/${appointmentId}`
    );
    return res;
  } catch (err: any) {
    console.error("Failed to delete appointment:", err);
    throw err;
  }
};
