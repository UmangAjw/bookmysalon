export type Role = "admin" | "manager" | "staff";

export interface StaffMemberInput {
  salonId: string;
  staffMemberId: string;
  name: string;
  email: string;
  cell: string;
  role: Role;
}
