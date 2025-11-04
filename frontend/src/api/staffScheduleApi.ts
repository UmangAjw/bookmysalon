import axiosInstance from "./axiosInstance";
import type { StaffScheduleInput } from "../types/staffSchedule";

// ------------------ Create a schedule ------------------
export const createStaffSchedule = (
  salonId: string,
  data: Omit<StaffScheduleInput, "salonId" | "date#staffMemberId">
) => axiosInstance.post(`/api/staffschedule/${salonId}`, data);

// ------------------ Get schedules ------------------

// Get all schedules for a salon
export const getAllSchedules = (salonId: string) =>
  axiosInstance.get<StaffScheduleInput[]>(`/api/staffschedule/${salonId}`);

// Get all schedules for a salon on a specific date
export const getSchedulesByDate = (salonId: string, date: string) =>
  axiosInstance.get<{ schedules: StaffScheduleInput[] }>(
    `/api/staffschedule/${salonId}`,
    {
      params: { date },
    }
  );

// Get all future schedules for a staff member
export const getSchedulesByStaff = (salonId: string, staffMemberId: string) =>
  axiosInstance.get<StaffScheduleInput[]>(`/api/staffschedule/${salonId}`, {
    params: { staffMemberId },
  });

// Get schedule for a specific staff member on a specific date
export const getScheduleByStaffAndDate = async (
  salonId: string,
  staffMemberId: string,
  date: string
): Promise<{ data: { schedules: StaffScheduleInput[] } }> => {
  const res = await axiosInstance.get(`/api/staffschedule/${salonId}`, {
    params: { staffMemberId, date },
  });
  return res;
};

// ------------------ Update a schedule ------------------
export const updateStaffSchedule = (
  salonId: string,
  staffMemberId: string,
  date: string,
  data: Partial<Omit<StaffScheduleInput, "salonId" | "staffMemberId" | "date">>
) =>
  axiosInstance.put(
    `/api/staffschedule/${salonId}/${staffMemberId}/${date}`,
    data
  );

// ------------------ Delete a schedule ------------------
export const deleteStaffSchedule = (
  salonId: string,
  staffMemberId: string,
  date: string
) =>
  axiosInstance.delete(
    `/api/staffschedule/${salonId}/${staffMemberId}/${date}`
  );
