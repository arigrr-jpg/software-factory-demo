import { migrate } from 'drizzle-orm/sqlite-proxy/migrator';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createDatabaseConnection, executeMigrationQueriesAtomically, type Database } from '../src/lib/db';

const here = dirname(fileURLToPath(import.meta.url));

export async function createTestDatabase(): Promise<Database> {
    const { db, sqlite } = createDatabaseConnection(':memory:');
    await migrate(
        db,
        async (queries: string[]): Promise<void> => executeMigrationQueriesAtomically(sqlite, queries),
        { migrationsFolder: join(here, 'migrations') },
    );
    return db;
}
