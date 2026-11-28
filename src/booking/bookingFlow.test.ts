import { describe, expect, it } from 'vitest';
import type { Service } from '@/types';
import { flowReducer, initFlow } from './bookingFlow';

const service: Service = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Teste',
  description: null,
  application_price: null,
  maintenance_price: null,
  duration_minutes: 60,
  image_path: null,
  active: true,
  sort_order: 0,
};

describe('fluxo de agendamento', () => {
  it('começa em "service" ou pula para "date" quando o serviço já foi escolhido', () => {
    expect(initFlow().step).toBe('service');
    expect(initFlow(service).step).toBe('date');
    expect(initFlow(service).service?.id).toBe(service.id);
  });

  it('avança passo a passo e volta', () => {
    let s = initFlow();
    s = flowReducer(s, { type: 'selectService', service });
    expect(s.step).toBe('date');
    s = flowReducer(s, { type: 'selectDate', date: '2026-12-04' });
    expect(s.step).toBe('time');
    s = flowReducer(s, { type: 'selectTime', time: '14:00' });
    expect(s.step).toBe('details');
    s = flowReducer(s, { type: 'back' });
    expect(s.step).toBe('time');
    s = flowReducer(s, { type: 'back' });
    expect(s.step).toBe('date');
  });

  it('escolher nova data descarta o horário; trocar serviço descarta data e horário', () => {
    let s = initFlow(service);
    s = flowReducer(s, { type: 'selectDate', date: '2026-12-04' });
    s = flowReducer(s, { type: 'selectTime', time: '14:00' });
    s = flowReducer(s, { type: 'selectDate', date: '2026-12-05' });
    expect(s.time).toBeNull();
    s = flowReducer(s, { type: 'selectTime', time: '10:00' });
    s = flowReducer(s, { type: 'selectService', service: { ...service, id: '22222222-2222-4222-8222-222222222222' } });
    expect(s.date).toBeNull();
    expect(s.time).toBeNull();
  });

  it('mantém os dados pessoais ao voltar e não volta antes do primeiro passo', () => {
    let s = initFlow();
    s = flowReducer(s, { type: 'setDetails', name: 'Maria Souza', phone: '(81) 98888-7777', consent: true });
    s = flowReducer(s, { type: 'back' });
    expect(s.step).toBe('service');
    expect(s.name).toBe('Maria Souza');
  });
});
