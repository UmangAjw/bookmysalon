export type Status = "available" | "booked" | "off";

export interface StaffScheduleInput {
  salonId: string;
  "date#staffMemberId": string;
  date: string;
  staffMemberId: string;
  startTime: string;
  endTime: string;
  status: Status;
}
