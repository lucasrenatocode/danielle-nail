import type { BookingConfirmation, Service } from '@/types';

export type Step = 'service' | 'date' | 'time' | 'details' | 'review' | 'done';

export interface FlowState {
  step: Step;
  service: Service | null;
  date: string | null;
  time: string | null;
  name: string;
  phone: string;
  consent: boolean;
  confirmation: BookingConfirmation | null;
}

export type FlowAction =
  | { type: 'selectService'; service: Service }
  | { type: 'selectDate'; date: string }
  | { type: 'selectTime'; time: string }
  | { type: 'setDetails'; name: string; phone: string; consent: boolean }
  | { type: 'goto'; step: Step }
  | { type: 'back' }
  | { type: 'done'; confirmation: BookingConfirmation };

export const STEP_ORDER: Step[] = ['service', 'date', 'time', 'details', 'review'];

export function initFlow(service?: Service | null): FlowState {
  return {
    step: service ? 'date' : 'service',
    service: service ?? null,
    date: null,
    time: null,
    name: '',
    phone: '',
    consent: false,
    confirmation: null,
  };
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'selectService':
      // trocar de procedimento invalida data e horário (a disponibilidade depende da duração)
      return { ...state, service: action.service, date: null, time: null, step: 'date' };
    case 'selectDate':
      return { ...state, date: action.date, time: null, step: 'time' };
    case 'selectTime':
      return { ...state, time: action.time, step: 'details' };
    case 'setDetails':
      return { ...state, name: action.name, phone: action.phone, consent: action.consent };
    case 'goto':
      return { ...state, step: action.step };
    case 'back': {
      const i = STEP_ORDER.indexOf(state.step);
      if (i <= 0) return state;
      return { ...state, step: STEP_ORDER[i - 1] as Step };
    }
    case 'done':
      return { ...state, step: 'done', confirmation: action.confirmation };
    default:
      return state;
  }
}
