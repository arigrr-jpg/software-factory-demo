import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcDir: string = join(import.meta.dirname, '..');
const globalCss: string = readFileSync(join(srcDir, 'styles/global.css'), 'utf8');

/** Every `rounded*` utility (with any variant prefix) and every raw `border-radius` declaration. */
const radiusToken: RegExp = /(?<![\w-])(?:[\w&[\]:-]*:)?rounded(?:-[\w[\].]+)*|border-radius/g;

/** Radii every file may use: the two tokens and what is round today. */
const allowed: ReadonlySet<string> = new Set(['rounded-box', 'rounded-control', 'rounded-full']);

/** The exceptions the style guide lists: the Traza's chart marks, the chip drawn on the card and the nav's desktop reset. */
const exceptions: Record<string, ReadonlySet<string>> = {
    'dev/factory.astro': new Set(['rounded-sm', 'rounded', 'rounded-t']),
    'components/PaymentCard.astro': new Set(['rounded-md']),
    'components/AppNav.astro': new Set(['lg:rounded-none']),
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
            .flatMap((line, index) =>
                [...line.matchAll(radiusToken)]
                    .map((match) => match[0])
                    .filter((token) => !allowed.has(token.replace(/^.*:/, '')) && !exceptions[name]?.has(token))
                    .map((token) => `${name}:${index + 1}: ${token}`),
            );
    });
}

describe('corner radius policy', () => {
    it('uses only the box and control tokens, rounded-full and the listed exceptions', () => {
        expect(findViolations()).toEqual([]);
    });

    it('defines both tokens in the theme without redefining Tailwind radius names', () => {
        expect(globalCss).toMatch(/--radius-box:\s*0\.5rem;/);
        expect(globalCss).toMatch(/--radius-control:\s*0\.75rem;/);
        expect(globalCss).not.toMatch(/--radius-(?:xs|sm|md|lg|xl|2xl|3xl|4xl):/);
    });

    it('lets the focus ring follow the element corner', () => {
        const focusRule: string | undefined = globalCss.match(/:focus-visible\s*\{[^}]*\}/)?.[0];
        expect(focusRule).toBeDefined();
        expect(focusRule).not.toMatch(/border-radius/);
    });
});
