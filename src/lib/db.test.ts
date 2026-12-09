import { describe, it, expect } from 'vitest';
import { createDatabaseConnection, executeMigrationQueriesAtomically } from './db';

describe('executeMigrationQueriesAtomically', () => {
    it('rolls back every statement when one of them fails', () => {
        const { sqlite } = createDatabaseConnection(':memory:');

        expect(() =>
            executeMigrationQueriesAtomically(sqlite, ['CREATE TABLE kept (id INTEGER)', 'NOT VALID SQL']),
        ).toThrow();

        const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'kept'").all();
        expect(tables).toEqual([]);
    });
});
