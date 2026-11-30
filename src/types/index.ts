export interface Service {
  id: string;
  name: string;
  description: string | null;
  application_price: number | null;
  maintenance_price: number | null;
  duration_minutes: number | null;
  image_path: string | null;
  active: boolean;
  sort_order: number;
}

export type ServiceInput = Omit<Service, 'id'>;

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface Appointment {
  id: string;
  customer_name: string;
  customer_phone: string;
  service_id: string;
  appointment_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM:SS
  end_time: string;
  status: AppointmentStatus;
  created_at: string;
  services: { name: string } | null;
}

export interface BusinessSettings {
  id: boolean;
  business_name: string;
  max_daily_appointments: number;
  opening_time: string | null;
  closing_time: string | null;
  break_start: string | null;
  break_end: string | null;
  business_days: number[];
  slot_step_minutes: number;
  buffer_minutes: number;
  min_notice_minutes: number;
  booking_horizon_days: number;
  timezone: string;
}

export interface BlockedDate {
  id: string;
  blocked_date: string;
  reason: string | null;
}

export interface BlockedTime {
  id: string;
  blocked_date: string;
  start_time: string;
  end_time: string;
  reason: string | null;
}

export interface BookingConfirmation {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  service_name: string;
  status: AppointmentStatus;
}

export interface AvailableDatesResponse {
  dates: string[];
  configured: boolean;
  today: string;
  horizon_end: string;
}
