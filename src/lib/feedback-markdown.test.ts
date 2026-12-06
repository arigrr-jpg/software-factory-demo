import { describe, it, expect } from 'vitest';
import { isMarkdownFile, proposalFromMarkdown } from './feedback-markdown';

describe('proposalFromMarkdown', () => {
    it('takes the first H1 as the title and the rest as the description', () => {
        const spec = '# Transferencias entre cuentas\n\n## Problem Statement\n\nHoy no puedo mover dinero.\n';
        expect(proposalFromMarkdown(spec)).toEqual({
            title: 'Transferencias entre cuentas',
            description: '## Problem Statement\n\nHoy no puedo mover dinero.',
        });
    });

    it('returns no title when the file has no H1', () => {
        expect(proposalFromMarkdown('## Problem Statement\n\nAlgo.')).toEqual({
            title: null,
            description: '## Problem Statement\n\nAlgo.',
        });
    });

    it('drops front matter, a BOM and Windows line endings', () => {
        const text = '\uFEFF---\nstatus: draft\n---\n# Título #\r\n\r\nCuerpo\r\n';
        expect(proposalFromMarkdown(text)).toEqual({ title: 'Título', description: 'Cuerpo' });
    });

    it('ignores headings of other levels and # inside text', () => {
        expect(proposalFromMarkdown('Intro #1\n\n## Sección\n\n# Real').title).toBe('Real');
    });
});

describe('isMarkdownFile', () => {
    it('accepts .md and .markdown, or a markdown MIME type', () => {
        expect(isMarkdownFile('spec.md', '')).toBe(true);
        expect(isMarkdownFile('SPEC.MARKDOWN', '')).toBe(true);
        expect(isMarkdownFile('notes', 'text/markdown')).toBe(true);
    });

    it('rejects other files', () => {
        expect(isMarkdownFile('foto.png', 'image/png')).toBe(false);
    });
});
