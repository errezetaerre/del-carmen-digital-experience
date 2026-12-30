import "server-only";
import { createHash } from "node:crypto";
import { catalogueFingerprint, type CatalogueSession } from "./operations";
import { assertCatalogueSnapshot, requireCatalogue, type CatalogueSnapshot } from "./snapshot";
import manifest from "./edicionPublica.json";

// The operator writes dc.catalogue.1. This reader handles artwork copy only.
// Empty pin = original catalogue. A deployment never follows the newest row.
const hex = /^[0-9a-f]{64}$/;
const states = { la_plancha: "reserved", torso_de_bevedere: "sold" } as const;

function check(test: unknown): asserts test {
    requireCatalogue(test, "invalid_editorial_version");
}

function record(value: unknown): asserts value is Record<string, unknown> {
    check(value !== null && typeof value === "object" && !Array.isArray(value));
}

function canonical(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(canonical);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a === b ? 0 : a < b ? -1 : 1)
        .map(([key, child]) => [key, canonical(child)]));
}

export function editionId(document: unknown) {
    return createHash("sha256").update(JSON.stringify(canonical(document))).digest("hex");
}

function checkedDocument(version: unknown) {
    record(version);
    const { id, document } = version;
    if (id === "") {
        check(Object.keys(version).length === 1);
        return undefined;
    }
    check(typeof id === "string" && hex.test(id));
    record(document);
    check(editionId(document) === id && document.format === "dc.catalogue.1");
    check(typeof document.parent === "string" && (document.parent === "" || hex.test(document.parent)));
    check(Array.isArray(document.links) && document.links.length === 0);
    record(document.availability);
    check(editionId(document.availability) === editionId(states));
    return document;
}

type Copy = { quote?: string; description?: string };

function setCopy(target: Copy | undefined, incoming: unknown) {
    check(target);
    record(incoming);
    for (const field of ["quote", "description"] as const) {
        const text = incoming[field];
        if (text === undefined) delete target[field];
        else {
            check(typeof text === "string");
            target[field] = text;
        }
    }
    // Reject an edition with changed prices, photos, memberships or any other
    // unsupported changes. Never replace entire artwork objects from JSON.
    check(editionId(target) === editionId(incoming));
}

export function projectEdition(source: CatalogueSnapshot, version: unknown = manifest): CatalogueSnapshot {
    const document = checkedDocument(version);
    if (!document) return source;
    const next = structuredClone(source);
    // Studio's base carries these two approved statuses. Keep the original
    // file/SQL parity check upstream and apply them only for an active edition.
    for (const id of Object.keys(states) as (keyof typeof states)[]) {
        const work = next.artworks.find(item => item.id === id);
        check(work);
        work.availability = states[id];
    }
    check(document.base === catalogueFingerprint(next));
    check(Array.isArray(document.records));
    const seen = new Set<string>();
    for (const entry of document.records) {
        record(entry);
        const { id, kind, version: revision } = entry;
        check(kind === "work" && typeof id === "string" && !seen.has(id));
        check(typeof revision === "number" && Number.isSafeInteger(revision) && revision > 0);
        seen.add(id);
        setCopy(next.artworks.find(work => work.id === id), entry.work);
        setCopy(next.artworkTranslations.find(t => t.artworkId === id && t.locale === "es"), entry.es);
    }
    assertCatalogueSnapshot(next);
    return next;
}

// Called only inside the snapshot's read-only transaction. Preview and local
// files use the approved manifest without needing access to production.
export async function readEdition(session: CatalogueSession, source: CatalogueSnapshot) {
    if (process.env.VERCEL_ENV !== "production") return projectEdition(source);
    if (!checkedDocument(manifest)) return source;
    const rows = await session.query("select document from dc_editorial.ediciones where id = $1", [manifest.id]);
    check(rows.length === 1);
    return projectEdition(source, { id: manifest.id, document: rows[0].document });
}
