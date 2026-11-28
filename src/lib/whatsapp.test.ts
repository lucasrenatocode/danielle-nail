import { describe, expect, it } from 'vitest';
import { buildBookingMessage, whatsappLink, whatsappLinkForCustomer } from './whatsapp';

describe('whatsapp', () => {
  const message = buildBookingMessage({
    name: ' Maria Souza ',
    service: 'Alongamento em gel',
    date: '2026-12-04',
    time: '14:30:00',
  });

  it('segue exatamente o modelo combinado', () => {
    expect(message).toBe(
      [
        'Olá, Danielle! Acabei de realizar um agendamento pelo seu site.',
        '',
        'Nome: Maria Souza',
        'Procedimento: Alongamento em gel',
        'Data: 04/12/2026',
        'Horário: 14:30',
        '',
        'Aguardo sua confirmação. Obrigada!',
      ].join('\n'),
    );
  });

  it('abre o número da Danielle com o texto codificado', () => {
    const link = whatsappLink(message);
    expect(link.startsWith('https://wa.me/5581985884202?text=')).toBe(true);
    const text = new URL(link).searchParams.get('text');
    expect(text).toBe(message);
  });

  it('link sem mensagem é só o número', () => {
    expect(whatsappLink()).toBe('https://wa.me/5581985884202');
  });

  it('link para cliente usa +55 e o telefone nacional', () => {
    expect(whatsappLinkForCustomer('81988887777')).toBe('https://wa.me/5581988887777');
  });
});
