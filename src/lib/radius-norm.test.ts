import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { findRadiusViolations, type RadiusViolation } from './radius-norm';

const root: string = fileURLToPath(new URL('../..', import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path: string = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(astro|css)$/.test(entry.name) ? [path] : [];
  });
}

describe('findRadiusViolations', () => {
  it('allows the two tokens and rounded-full', () => {
    expect(findRadiusViolations('src/x.astro', '<div class="rounded-box"><a class="rounded-control rounded-full">')).toEqual([]);
  });

  it.each(['rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-3xl', 'rounded-[2rem]', 'rounded', 'rounded-md', 'lg:rounded-none'])(
    'flags %s outside the exceptions',
    (cls: string) => {
      const found: RadiusViolation[] = findRadiusViolations('src/x.astro', `<div class="p-4 ${cls}">`);
      expect(found.map((v: RadiusViolation) => v.match)).toEqual([cls.replace(/^lg:/, '')]);
    },
  );

  it('does not read the tokens or other words as radii', () => {
    expect(findRadiusViolations('src/x.astro', 'class="rounded-box" data-rounded="x" surrounded')).toEqual([]);
  });

  it('keeps the listed exceptions in their own files only', () => {
    expect(findRadiusViolations('src/dev/factory.astro', 'h-3 rounded rounded-t rounded-sm')).toEqual([]);
    expect(findRadiusViolations('src/components/PaymentCard.astro', 'h-8 rounded-md')).toEqual([]);
    expect(findRadiusViolations('src/components/AppNav.astro', 'lg:rounded-none')).toEqual([]);
    expect(findRadiusViolations('src/components/AccountCard.astro', 'rounded-md')).toHaveLength(1);
  });

  it('flags a border-radius unless it uses a token, with its line', () => {
    expect(findRadiusViolations('src/a.css', 'a {\n  border-radius: 0.5rem;\n}')).toEqual([
      { file: 'src/a.css', line: 2, match: 'border-radius: 0.5rem' },
    ]);
    expect(findRadiusViolations('src/a.css', 'a { border-radius: var(--radius-box); }')).toEqual([]);
  });
});

describe('the app follows the radius norm', () => {
  it('has no .astro or .css file under src/ with a radius outside the norm', () => {
    const violations: RadiusViolation[] = sourceFiles(join(root, 'src')).flatMap((path: string) =>
      findRadiusViolations(relative(root, path).split('\\').join('/'), readFileSync(path, 'utf8')),
    );
    expect(violations).toEqual([]);
  });

  it('defines both tokens in the theme without redefining Tailwind names', () => {
    const css: string = readFileSync(join(root, 'src/styles/global.css'), 'utf8');
    expect(css).toMatch(/--radius-box:\s*0\.5rem;/);
    expect(css).toMatch(/--radius-control:\s*0\.75rem;/);
    expect(css).not.toMatch(/--radius-(sm|md|lg|xl|2xl|3xl)\s*:/);
  });
});
