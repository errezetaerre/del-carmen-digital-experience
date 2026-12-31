import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { loadCatalogueSource } from "../scripts/lib/catalogueSource.mjs";
import { serverModules } from "../scripts/lib/loadProjectModule.mjs";

const require = createRequire(import.meta.url);
const root = new URL("../src/domains/home/sections/hero/", import.meta.url);
const load = serverModules();
const source = loadCatalogueSource();
const cover = source.artworks.find(work => work.id === source.homeCuration.hero.artworkId);
const { getSiteMessages } = load("src/i18n/messages.ts");

// Render the actual server components. Only the framework context, link wrappers
// and CSS module names are substituted for Node's test runner.
function render(artwork, locale = "en") {
    const strings = getSiteMessages(locale);
    const mocks = {
        "next-intl": { useLocale: () => locale, useTranslations: namespace => key => strings[namespace][key] },
        "@/i18n/navigation": "a",
        "@/shared/ui/button": { LinkButton: ({ href, children }) => React.createElement("a", { href }, children) },
        "./Hero.module.css": { quote: "quote", card: "card" },
        "@/shared/ui/artwork/ArtworkBadges.module.css": {},
    };
    function dependency(name) {
        if (Object.hasOwn(mocks, name)) return mocks[name];
        if (name.startsWith("@/")) return load("src/" + name.slice(2));
        if (!name.startsWith(".")) return require(name);
        const path = new URL(name + ".tsx", root);
        const code = ts.transpileModule(readFileSync(path, "utf8"), {
            fileName: path.pathname,
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
                jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
        }).outputText;
        const mod = { exports: {} };
        new Function("require", "module", "exports", code)(dependency, mod, mod.exports);
        return mod.exports;
    }
    return renderToStaticMarkup(React.createElement(dependency("./Hero").default, { artwork }));
}

test("one cover in each locale links to the complete work and the selected series", () => {
    for (const locale of ["en", "es"]) {
        const html = render(cover, locale);
        assert.equal(html.match(/<h1>/g)?.length, 1);
        assert.equal(html.match(/<article /g)?.length, 1);
        assert.equal(html.match(/class="quote"/g)?.length, 1);
        assert.ok(html.includes(getSiteMessages(locale).Artwork.viewDetails));
        assert.ok(html.includes("/artworks/" + cover.slug + "?experience=standard"));
        assert.ok(html.includes("/series/" + cover.seriesId + "?artwork=" + cover.slug));
        assert.ok(html.includes(getSiteMessages(locale).Home.exploreCollection));
    }
});

test("long editorial text stays intact and an absent quote leaves no empty paragraph", () => {
    const quote = "A very long line. ".repeat(32).trim();
    assert.ok(render({ ...cover, quote }).includes("“" + quote + "”"));
    assert.doesNotMatch(render({ ...cover, quote: undefined }), /class="quote"/);
    const css = readFileSync(new URL("Hero.module.css", root), "utf8");
    assert.match(css, /\.quote\s*\{[^}]*-webkit-line-clamp:\s*2;[^}]*overflow:\s*hidden;/);
    assert.match(css, /\.quote\s*\{[^}]*text-overflow:\s*ellipsis;/);
});

test("the browser selects one portrait or landscape image, with primary and empty fallbacks", () => {
    const html = render(cover);
    assert.equal(html.match(/<img /g)?.length, 1);
    assert.match(html, /<source media="\(orientation: portrait\)"/);
    for (const photo of [cover.images.heroPortrait, cover.images.heroLandscape]) {
        assert.ok(html.includes(encodeURIComponent(photo.src)) || html.includes(photo.src));
    }
    const fallback = render({ ...cover, images: { primary: cover.images.primary } });
    assert.ok(fallback.includes(encodeURIComponent(cover.images.primary.src)) || fallback.includes(cover.images.primary.src));
    const empty = render(undefined);
    assert.doesNotMatch(empty, /<article|<picture/);
    assert.ok(empty.includes('href="/collections"'));
});
