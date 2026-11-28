const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatBRL(value: number): string {
  return brl.format(value);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Normaliza telefone brasileiro para dígitos nacionais (DDD + número).
 * Mesma regra do banco (normalize_br_phone). Retorna null se inválido.
 */
export function normalizeBrPhone(value: string): string | null {
  let d = digitsOnly(value);
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
  if (d.length === 11 && d[2] === '9') return d;
  if (d.length === 10 && d[2] !== undefined && d[2] >= '2' && d[2] <= '5') return d;
  return null;
}

export function isValidBrPhone(value: string): boolean {
  return normalizeBrPhone(value) !== null;
}

/** Máscara progressiva: (81) 98588-4202 / (81) 3333-4444 */
export function maskPhone(raw: string): string {
  const d = digitsOnly(raw).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  const mobile = rest.startsWith('9');
  const split = mobile ? 5 : 4;
  if (rest.length <= split) return `(${ddd}) ${rest}`;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}

/** Mesma regra do banco: 3 a 120 caracteres e pelo menos um espaço (nome + sobrenome). */
export function isValidFullName(name: string): boolean {
  const n = name.trim();
  return n.length >= 3 && n.length <= 120 && /\s/.test(n);
}

/** Dígitos nacionais -> "(81) 98588-4202" para exibição no painel. */
export function formatStoredPhone(digits: string): string {
  return maskPhone(digits);
}

/**
 * Converte o texto digitado ("120", "120,50", "1.200,00") em número.
 * Vazio -> null (preço ainda não cadastrado). Inválido ou negativo -> undefined.
 */
export function parsePriceInput(value: string): number | null | undefined {
  const t = value.trim().replace(/^R\$\s*/i, '');
  if (t === '') return null;
  const normalized = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return undefined;
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 && n < 100000 ? n : undefined;
}

/** Número -> texto editável ("120,50"); null -> "". */
export function priceToInput(value: number | null): string {
  return value === null ? '' : value.toFixed(2).replace('.', ',');
}
