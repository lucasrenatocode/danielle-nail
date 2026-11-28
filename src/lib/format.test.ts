import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  isValidBrPhone,
  isValidFullName,
  maskPhone,
  normalizeBrPhone,
  parsePriceInput,
  priceToInput,
} from './format';

describe('telefone', () => {
  it('aplica máscara progressiva de celular e fixo', () => {
    expect(maskPhone('')).toBe('');
    expect(maskPhone('8')).toBe('(8');
    expect(maskPhone('81')).toBe('(81');
    expect(maskPhone('819')).toBe('(81) 9');
    expect(maskPhone('81985884202')).toBe('(81) 98588-4202');
    expect(maskPhone('8133334444')).toBe('(81) 3333-4444');
    expect(maskPhone('(81) 98588-4202999')).toBe('(81) 98588-4202');
  });

  it('normaliza para dígitos nacionais (igual ao banco)', () => {
    expect(normalizeBrPhone('(81) 98588-4202')).toBe('81985884202');
    expect(normalizeBrPhone('+55 81 98588-4202')).toBe('81985884202');
    expect(normalizeBrPhone('5581985884202')).toBe('81985884202');
    expect(normalizeBrPhone('81 3333-4444')).toBe('8133334444');
  });

  it('rejeita telefones inválidos', () => {
    expect(isValidBrPhone('12345')).toBe(false);
    expect(isValidBrPhone('(81) 88588-4202')).toBe(false); // celular precisa do 9
    expect(isValidBrPhone('81985884')).toBe(false);
    expect(isValidBrPhone('')).toBe(false);
  });
});

describe('nome', () => {
  it('exige nome e sobrenome', () => {
    expect(isValidFullName('Maria Souza')).toBe(true);
    expect(isValidFullName('  Ana Paula  ')).toBe(true);
    expect(isValidFullName('Maria')).toBe(false);
    expect(isValidFullName('Ma')).toBe(false);
    expect(isValidFullName('')).toBe(false);
  });
});

describe('duração', () => {
  it('formata minutos', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(90)).toBe('1h30');
    expect(formatDuration(135)).toBe('2h15');
  });
});

describe('preço digitado no painel', () => {
  it('aceita formatos brasileiros e vazio', () => {
    expect(parsePriceInput('')).toBeNull();
    expect(parsePriceInput('120')).toBe(120);
    expect(parsePriceInput('120,50')).toBe(120.5);
    expect(parsePriceInput('R$ 1.200,00')).toBe(1200);
    expect(parsePriceInput('99.9')).toBe(99.9);
  });
  it('rejeita valores inválidos', () => {
    expect(parsePriceInput('abc')).toBeUndefined();
    expect(parsePriceInput('-5')).toBeUndefined();
    expect(parsePriceInput('10,999')).toBeUndefined();
  });
  it('formata para edição', () => {
    expect(priceToInput(null)).toBe('');
    expect(priceToInput(120.5)).toBe('120,50');
  });
});
