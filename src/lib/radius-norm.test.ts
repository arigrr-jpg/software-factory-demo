import { readdirSync, readFileSync, type Dirent } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { findRadiusViolations, type RadiusViolation } from './radius-norm';

const root: string = fileURLToPath(new URL('../..', import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry: Dirent) => {
    const path: string = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(astro|css)$/.test(entry.name) ? [path] : [];
  });
}

function matches(file: string, source: string): string[] {
  return findRadiusViolations(file, source).map((v: RadiusViolation) => v.match);
}

describe('findRadiusViolations', () => {
  it('allows the two tokens and rounded-full', () => {
    expect(findRadiusViolations('src/x.astro', '<div class="rounded-box"><a class="rounded-control rounded-full">')).toEqual([]);
  });

  it.each(['rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-3xl', 'rounded-[2rem]', 'rounded', 'rounded-md', 'lg:rounded-none'])(
    'flags %s outside the exceptions',
    (cls: string) => {
      expect(matches('src/x.astro', `<div class="p-4 ${cls}">`)).toEqual([cls.replace(/^lg:/, '')]);
    },
  );

  it('does not read the tokens or other words as radii', () => {
    expect(findRadiusViolations('src/x.astro', 'class="rounded-box" data-rounded="x" surrounded')).toEqual([]);
  });

  it.each([
    ['src/dev/factory.astro', 'h-3 rounded rounded-t rounded-sm'],
    ['src/components/PaymentCard.astro', 'h-8 rounded-md'],
    ['src/components/AppNav.astro', 'lg:rounded-none'],
  ])('allows the listed exception in %s', (file: string, source: string) => {
    expect(findRadiusViolations(file, source)).toEqual([]);
  });

  it('flags an exception outside its own file', () => {
    expect(matches('src/components/AccountCard.astro', 'rounded-md')).toEqual(['rounded-md']);
  });

  it('flags a border-radius that does not use a token, with its line', () => {
    expect(findRadiusViolations('src/a.css', 'a {\n  border-radius: 0.5rem;\n}')).toEqual([
      { file: 'src/a.css', line: 2, match: 'border-radius: 0.5rem' },
    ]);
  });

  it('allows a border-radius that uses a token', () => {
    expect(findRadiusViolations('src/a.css', 'a { border-radius: var(--radius-box); }')).toEqual([]);
  });
});

describe('src/ against the radius norm', () => {
  it('has no .astro or .css file with a radius outside the norm', () => {
    const violations: RadiusViolation[] = sourceFiles(join(root, 'src')).flatMap((path: string) =>
      findRadiusViolations(relative(root, path).split('\\').join('/'), readFileSync(path, 'utf8')),
    );
    expect(violations).toEqual([]);
  });
});

describe('global.css radius tokens', () => {
  const css: string = readFileSync(join(root, 'src/styles/global.css'), 'utf8');

  it('defines rounded-box as 8 px and rounded-control as 12 px', () => {
    expect([css.match(/--radius-box:\s*([^;]+);/)?.[1], css.match(/--radius-control:\s*([^;]+);/)?.[1]]).toEqual(['0.5rem', '0.75rem']);
  });

  it('does not redefine Tailwind radius names', () => {
    expect(css).not.toMatch(/--radius-(xs|sm|md|lg|xl|2xl|3xl|4xl)\s*:/);
  });
});
