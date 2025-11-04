import axiosInstance from "./axiosInstance";
import type { StaffMemberInput } from "../types/staffMember";

// Create a staff member under a salon
export const createStaffMember = (
  salonId: string,
  data: Omit<StaffMemberInput, "staffMemberId" | "salonId">
) => axiosInstance.post(`/api/staffmember/${salonId}`, data);

// Get all staff members for a salon
export const getAllStaffMembers = (salonId: string) =>
  axiosInstance.get<StaffMemberInput[]>(`/api/staffmember/${salonId}`);

// Get a staff member by ID
export const getStaffMemberById = (salonId: string, staffMemberId: string) =>
  axiosInstance.get<StaffMemberInput>(
    `/api/staffmember/${salonId}/${staffMemberId}`
  );

// Update a staff member by ID
export const updateStaffMember = (
  salonId: string,
  staffMemberId: string,
  data: Partial<Omit<StaffMemberInput, "salonId" | "staffMemberId">>
) => axiosInstance.put(`/api/staffmember/${salonId}/${staffMemberId}`, data);

// Delete a staff member by ID
export const deleteStaffMember = (salonId: string, staffMemberId: string) =>
  axiosInstance.delete(`/api/staffmember/${salonId}/${staffMemberId}`);

// Get staff members by email (via GSI)
export const getStaffMembersByEmail = (email: string) =>
  axiosInstance.get<StaffMemberInput>(
    `/api/staffmember?email=${encodeURIComponent(email)}`
  );
