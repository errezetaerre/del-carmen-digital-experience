import assert from "node:assert/strict";
import test from "node:test";
import { serverModules } from "../scripts/lib/loadProjectModule.mjs";

const load = serverModules();
const { galleryPrice, formatGalleryPrice } = load("src/domains/artworks/presentation/galleryPrice.ts");
const { readFileCatalogue } = load("src/server/catalogue/fileReader.ts");
const sample = { creationStatus: "completed", availability: "available" };
const price = { currency: "USD", amount: 41.75 };

test("only complete, available works can carry a public amount", () => {
    const work = { ...sample, price };
    assert.deepEqual(galleryPrice(work), price);
    for (const availability of ["reserved", "sold", "unavailable", "private-collection", undefined]) {
        assert.equal(galleryPrice({ ...work, availability }), undefined);
    }
    for (const creationStatus of ["planned", "in-progress", undefined]) {
        assert.equal(galleryPrice({ ...work, creationStatus }), undefined);
    }
});

test("prices require a positive exact amount in USD or CRC and no extra fields", () => {
    const project = price => galleryPrice({ ...sample, price });
    assert.equal(project(undefined), undefined);
    for (const amount of [0, -1, 0.001, 4.001, NaN, Infinity, "1200", null, Number.MAX_SAFE_INTEGER]) {
        assert.equal(project({ ...price, amount }), undefined);
    }
    for (const currency of ["", "EUR", "usd", "CRC ", undefined]) {
        assert.equal(project({ ...price, currency }), undefined);
    }
    for (const currency of ["USD", "CRC"]) {
        const valid = { amount: 1600.75, currency };
        const visible = project({ ...valid, extra: "never public" });
        assert.deepEqual(visible, valid);
        for (const [locale, region] of [["en", "en-US"], ["es", "es-CR"]]) {
            const shown = formatGalleryPrice(visible, locale);
            assert.match(shown, new RegExp(currency));
            assert.ok(shown.includes(new Intl.NumberFormat(region).format(valid.amount)));
        }
    }
});

test("both languages share the public price filter, while the raw repository remains unchanged", () => {
    const repo = readFileCatalogue();
    const original = repo.getArtworks();
    const views = repo.getArtworkViews(["en", "es"]);
    const { localizeArtwork } = load("src/i18n/artworkCopy.ts");
    assert.equal(views.length, original.length);
    for (const view of views) {
        const raw = original.find(work => work.id === view.id);
        const priced = raw.availability === "available" && raw.creationStatus === "completed" && !!raw.price;
        for (const locale of ["en", "es"]) {
            const localized = localizeArtwork(view, locale);
            assert.equal(Object.hasOwn(localized, "price"), priced, view.slug);
            assert.deepEqual(localized.price, priced ? raw.price : undefined);
        }
    }
    assert.deepEqual(repo.getArtworks(), original);
});
