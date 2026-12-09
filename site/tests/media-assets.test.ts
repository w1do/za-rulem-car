import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { media } from '../src/lib/media/assets';
import type { MediaAsset } from '../src/lib/media/assets';

/**
 * Реестр `lib/media/assets.ts` — единственный источник пути, alt и размеров
 * картинки. Тест сверяет его с файлами в `site/public/media`: битая запись
 * иначе всплывает только в браузере сдвигом макета.
 */
const MEDIA_DIR = fileURLToPath(new URL('../public/media/', import.meta.url));

interface RegistryEntry {
  readonly path: string;
  readonly asset: MediaAsset;
}

/** Декоративные слои: пустой alt, в дерево доступности не попадают. */
function isDecorative(path: string): boolean {
  return path.startsWith('backgrounds.') || path.startsWith('decor.') || path === 'home.heroBackground';
}

function isAsset(value: unknown): value is MediaAsset {
  return typeof value === 'object' && value !== null && 'src' in value && 'alt' in value;
}

function collect(node: unknown, prefix: string, entries: RegistryEntry[]): RegistryEntry[] {
  if (isAsset(node)) {
    entries.push({ path: prefix, asset: node });
    return entries;
  }
  if (typeof node === 'object' && node !== null) {
    for (const [key, value] of Object.entries(node)) {
      collect(value, prefix === '' ? key : `${prefix}.${key}`, entries);
    }
  }
  return entries;
}

const entries = collect(media, '', []);

function filePath(asset: MediaAsset): string {
  return `${MEDIA_DIR}${asset.src.replace('/media/', '')}`;
}

describe('реестр картинок сайта', () => {
  it('каждый ассет — локальный файл в public/media', () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const { path, asset } of entries) {
      expect(asset.src, `${path}: адрес только локальный`).toMatch(/^\/media\/[^/]+\.(svg|png)$/);
      expect(asset.src, `${path}: без хотлинка`).not.toContain('://');
      expect(existsSync(filePath(asset)), `${path}: файл ${asset.src} на месте`).toBe(true);
    }
  });

  it('ширина и высота совпадают с viewBox файла', () => {
    for (const { path, asset } of entries) {
      if (!asset.src.endsWith('.svg')) continue;
      const svg = readFileSync(filePath(asset), 'utf8');
      const viewBox = /viewBox="([^"]+)"/.exec(svg);
      expect(viewBox, `${path}: у SVG есть viewBox`).not.toBeNull();
      const [, , width = '', height = ''] = (viewBox?.[1] ?? '').split(' ');
      expect({ width: asset.width, height: asset.height }, `${path}: размеры из viewBox`).toEqual({
        width: Number(width),
        height: Number(height),
      });
    }
  });

  it('декоративные слои без alt, содержательные — с русским alt', () => {
    for (const { path, asset } of entries) {
      if (isDecorative(path)) {
        expect(asset.alt, `${path}: декоративный слой без alt`).toBe('');
        continue;
      }
      expect(asset.alt.length, `${path}: alt непустой`).toBeGreaterThan(0);
      expect(asset.alt, `${path}: alt по-русски`).toMatch(/[А-Яа-яЁё]/);
    }
  });
});
