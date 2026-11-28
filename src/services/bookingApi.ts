import type { AvailableDatesResponse, BookingConfirmation } from '@/types';
import { callFunction } from './client';

export function fetchAvailableDates(serviceId: string, from: string, to: string) {
  return callFunction<AvailableDatesResponse>('availability', {
    action: 'dates',
    service_id: serviceId,
    from,
    to,
  });
}

export async function fetchAvailableSlots(serviceId: string, date: string): Promise<string[]> {
  const res = await callFunction<{ slots: string[] }>('availability', {
    action: 'slots',
    service_id: serviceId,
    date,
  });
  return res.slots;
}

export interface BookingRequest {
  serviceId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  consent: boolean;
}

export async function createBooking(req: BookingRequest): Promise<BookingConfirmation> {
  const res = await callFunction<{ appointment: BookingConfirmation }>('book-appointment', {
    service_id: req.serviceId,
    date: req.date,
    time: req.time,
    name: req.name,
    phone: req.phone,
    consent: req.consent,
  });
  return res.appointment;
}
