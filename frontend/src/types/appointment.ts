export interface Appointment {
  salonId: string;
  appointmentId: string;
  staffMemberId: string;
  services: string[];
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  clientName: string;
  clientPhone: string;
  totalPrice?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface EnrichedAppointment extends Appointment {
  staffName: string;
  serviceNames: string[];
}
