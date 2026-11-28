import { CONTACT } from './config';
import { formatShortDate, formatTime } from './dates';

export interface BookingMessageData {
  name: string;
  service: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
}

/** Texto exato combinado com a Danielle para a confirmação por WhatsApp. */
export function buildBookingMessage({ name, service, date, time }: BookingMessageData): string {
  return [
    'Olá, Danielle! Acabei de realizar um agendamento pelo seu site.',
    '',
    `Nome: ${name.trim()}`,
    `Procedimento: ${service}`,
    `Data: ${formatShortDate(date)}`,
    `Horário: ${formatTime(time)}`,
    '',
    'Aguardo sua confirmação. Obrigada!',
  ].join('\n');
}

/** Abre o WhatsApp da Danielle com a mensagem preenchida; quem envia é a cliente. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${CONTACT.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const GENERAL_WHATSAPP_MESSAGE = 'Olá, Danielle! Vim pelo seu site e gostaria de mais informações.';

/** Link para a conversa de uma cliente (uso do painel). Telefone nacional -> +55. */
export function whatsappLinkForCustomer(nationalPhone: string, message?: string): string {
  const base = `https://wa.me/55${nationalPhone}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
