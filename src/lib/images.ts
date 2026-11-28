import { supabase } from './supabase';

export type PhotoCategory = 'francesinhas' | 'cores' | 'arte';

export interface Photo {
  key: string;
  src: string;
  srcSm: string;
  width: number;
  height: number;
  alt: string;
  category: PhotoCategory;
}

export const PHOTO_CATEGORIES: { id: PhotoCategory; label: string }[] = [
  { id: 'francesinhas', label: 'Francesinhas' },
  { id: 'cores', label: 'Cores e efeitos' },
  { id: 'arte', label: 'Glitter e arte' },
];

const urls = import.meta.glob('../assets/photos/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function url(name: string): string {
  const found = urls[`../assets/photos/${name}.webp`];
  if (!found) throw new Error(`Foto não encontrada: ${name}`);
  return found;
}

/** Dimensões reais dos arquivos originais fornecidos (para evitar distorção e layout shift). */
const META: Omit<Photo, 'src' | 'srcSm'>[] = [
  {
    key: 'burgundy-gold',
    width: 655,
    height: 880,
    category: 'francesinhas',
    alt: 'Unhas em gel com francesinha vinho e detalhe dourado, com uma unha inteira em vinho, sobre tecido acetinado claro',
  },
  {
    key: 'french-glitter',
    width: 885,
    height: 888,
    category: 'francesinhas',
    alt: 'Unhas em gel nude com francesinha diagonal branca e glitter dourado na ponta',
  },
  {
    key: 'pearl-chrome',
    width: 873,
    height: 884,
    category: 'cores',
    alt: 'Unhas longas em gel com acabamento perolado e reflexo cromado dourado',
  },
  {
    key: 'caramel',
    width: 871,
    height: 874,
    category: 'cores',
    alt: 'Unhas amendoadas em gel na cor caramelo com brilho espelhado',
  },
  {
    key: 'glitter-spiral',
    width: 886,
    height: 874,
    category: 'arte',
    alt: 'Unhas quadradas em gel com degradê leitoso e glitter com linhas brancas finas na ponta',
  },
  {
    key: 'gold-leaf',
    width: 708,
    height: 879,
    category: 'arte',
    alt: 'Unhas em gel nude com francesinha branca, glitter dourado e desenho delicado de folhas',
  },
];

export const PHOTOS: Photo[] = META.map((m) => ({
  ...m,
  src: url(m.key),
  srcSm: url(`${m.key}-sm`),
}));

const byKey = new Map(PHOTOS.map((p) => [p.key, p]));

export function getPhoto(key: string): Photo {
  const p = byKey.get(key);
  if (!p) throw new Error(`Foto desconhecida: ${key}`);
  return p;
}

export function isBundledPhoto(path: string | null | undefined): path is string {
  return !!path && byKey.has(path);
}

/**
 * Resolve o image_path de um serviço:
 *  - chave de foto da biblioteca do site (ex.: "burgundy-gold");
 *  - URL completa (https://...);
 *  - caminho no bucket público "service-images" do Supabase Storage.
 */
export function resolveServiceImage(path: string | null): { src: string; srcSm?: string; alt: string } | null {
  if (!path) return null;
  const bundled = byKey.get(path);
  if (bundled) return { src: bundled.src, srcSm: bundled.srcSm, alt: bundled.alt };
  if (/^https?:\/\//i.test(path)) return { src: path, alt: '' };
  if (!supabase) return null;
  const { data } = supabase.storage.from('service-images').getPublicUrl(path);
  return { src: data.publicUrl, alt: '' };
}
