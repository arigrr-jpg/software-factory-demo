import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcDir: string = join(import.meta.dirname, '..');

/** Radius utilities and declarations the style guide replaces with `rounded-box` / `rounded-control`. */
const forbidden: RegExp = /(?<![\w-])rounded-(?:sm|md|lg|xl|2xl|3xl|\[[^\]]*\])(?![\w-])|(?<![\w-])rounded(?![\w-])|border-radius/g;

/** The exceptions the style guide lists: the Traza's chart marks and the chip drawn on the card. */
const exceptions: Record<string, RegExp> = {
    'dev/factory.astro': /rounded-sm \$\{|overflow-hidden rounded"|h-3 rounded \$\{|overflow-hidden rounded'/,
    'components/PaymentCard.astro': /h-8 w-11 rounded-md/,
};

function listFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path: string = join(dir, entry.name);
        if (entry.isDirectory()) return listFiles(path);
        return /\.(astro|css)$/.test(entry.name) ? [path] : [];
    });
}

function findViolations(): string[] {
    return listFiles(srcDir).flatMap((file) => {
        const name: string = relative(srcDir, file).replaceAll('\\', '/');
        return readFileSync(file, 'utf8')
            .split('\n')
            .flatMap((line, index) => {
                if (!line.match(forbidden)) return [];
                if (exceptions[name]?.test(line)) return [];
                return [`${name}:${index + 1}: ${line.trim()}`];
            });
    });
}

describe('corner radius policy', () => {
    it('uses only the box and control tokens, rounded-full and the listed exceptions', () => {
        expect(findViolations()).toEqual([]);
    });

    it('defines both tokens in the theme without redefining Tailwind radius names', () => {
        const css: string = readFileSync(join(srcDir, 'styles/global.css'), 'utf8');
        expect(css).toMatch(/--radius-box:\s*0\.5rem;/);
        expect(css).toMatch(/--radius-control:\s*0\.75rem;/);
        expect(css).not.toMatch(/--radius-(?:sm|md|lg|xl|2xl|3xl):/);
    });

    it('lets the focus ring follow the element corner', () => {
        const css: string = readFileSync(join(srcDir, 'styles/global.css'), 'utf8');
        const focusRule: string | undefined = css.match(/:focus-visible\s*\{[^}]*\}/)?.[0];
        expect(focusRule).toBeDefined();
        expect(focusRule).not.toMatch(/border-radius/);
    });
});
