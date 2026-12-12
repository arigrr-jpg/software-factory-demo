import { describe, expect, it } from 'vitest';
import { MAX_DESCRIPTION, parseFeedback } from './feedback';

describe('parseFeedback', () => {
    it('trims and defaults the page', () => {
        expect(parseFeedback({ title: ' Bug ', description: ' Broke ' })).toEqual({
            title: 'Bug',
            description: 'Broke',
            page: '/',
        });
    });

    it.each([null, 'text', {}, { title: 'x' }, { title: ' ', description: 'y' }])(
        'rejects %j',
        (body) => {
            expect(typeof parseFeedback(body)).toBe('string');
        },
    );

    it('rejects an overlong title', () => {
        expect(typeof parseFeedback({ title: 'x'.repeat(201), description: 'y' })).toBe('string');
    });

    it('fits a whole spec but rejects an overlong description', () => {
        expect(typeof parseFeedback({ title: 't', description: 'y'.repeat(MAX_DESCRIPTION) })).toBe('object');
        expect(typeof parseFeedback({ title: 't', description: 'y'.repeat(MAX_DESCRIPTION + 1) })).toBe('string');
    });
});
