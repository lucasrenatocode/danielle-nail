/** Erro de API com um código estável (o mesmo que o backend devolve). */
export class ApiError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
  }
}

export function errorCode(err: unknown): string {
  if (err instanceof ApiError) return err.code;
  if (err instanceof Error && err.message) return err.message;
  return 'unknown';
}

const BOOKING_MESSAGES: Record<string, string> = {
  slot_unavailable: 'Esse horário acabou de ser reservado por outra pessoa. Escolha outro horário.',
  daily_limit: 'Esse dia já atingiu o limite de atendimentos. Escolha outra data.',
  duplicate_booking: 'Já existe um agendamento neste dia com esse telefone. Escolha outra data ou fale com a Danielle.',
  service_unavailable: 'Esse procedimento não está disponível para agendamento online no momento.',
  not_configured: 'A agenda ainda não está aberta para agendamentos online.',
  invalid_name: 'Informe seu nome completo (nome e sobrenome).',
  invalid_phone: 'Informe um telefone válido com DDD.',
  invalid_slot: 'Não foi possível validar a data e o horário escolhidos.',
  invalid_request: 'Não foi possível validar os dados informados. Revise e tente de novo.',
  rate_limited: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.',
  network: 'Não foi possível conectar. Verifique sua internet e tente novamente.',
  not_configured_frontend: 'O agendamento online ainda não foi conectado ao servidor.',
};

export function friendlyBookingError(err: unknown): string {
  return (
    BOOKING_MESSAGES[errorCode(err)] ??
    'Não foi possível concluir agora. Tente novamente em instantes ou fale com a Danielle pelo WhatsApp.'
  );
}

const ADMIN_MESSAGES: Record<string, string> = {
  slot_unavailable: 'Esse horário não está disponível.',
  daily_limit: 'Esse dia já atingiu o limite de atendimentos.',
  duplicate_booking: 'Essa cliente já tem um agendamento nesse dia.',
  not_reschedulable: 'Só é possível reagendar reservas pendentes ou confirmadas.',
  forbidden: 'Você não tem permissão para esta ação.',
  cannot_reactivate: 'Uma reserva cancelada não pode ser reativada. Peça um novo agendamento.',
};

export function friendlyAdminError(err: unknown): string {
  const code = errorCode(err);
  if (ADMIN_MESSAGES[code]) return ADMIN_MESSAGES[code];
  if (/23503|foreign key/i.test(code)) return 'Este item está em uso e não pode ser removido.';
  if (/duplicate key|unique/i.test(code)) return 'Já existe um registro igual.';
  return 'Não foi possível concluir a ação. Tente novamente.';
}
