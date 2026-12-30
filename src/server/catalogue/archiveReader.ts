import "server-only";
import { assertCatalogueEquivalent, readCatalogueRows, verifyCatalogueSchema, type CatalogueDatabase } from "./operations";
import { createCatalogueReader } from "./reader";
import { readEdition } from "./release";
import { catalogueFromRows } from "./rows";
import { catalogueSchemaVersion } from "./schemaVersion";
import type { CatalogueSnapshot } from "./snapshot";

export function createArtworkArchiveReader(database: CatalogueDatabase, expected: CatalogueSnapshot, options: { ttlMs?: number; now?: () => number } = {}) {
    const baseline = structuredClone(expected);
    return createCatalogueReader(database, {
        ...options,
        loadSnapshot: () => database.transaction(async session => {
            await verifyCatalogueSchema(session, catalogueSchemaVersion);
            const actual = catalogueFromRows(await readCatalogueRows(session));
            assertCatalogueEquivalent(baseline, actual);
            return readEdition(session, actual);
        }, true),
    });
}
