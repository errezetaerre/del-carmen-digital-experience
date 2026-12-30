import { getArtworkDetailCatalogue } from "@/server/catalogue/detailSource";
import { localizeArtwork } from "@/i18n/artworkCopy";
import { isArtworkAvailable } from "@/domains/artworks/presentation/getArtworkPresentation";
import { getSiteMessages } from "@/i18n/messages";
import { activateLocale } from "@/i18n/server";
import { createPageMetadata } from "@/shared/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
    const locale = await activateLocale(params);
    const copy = getSiteMessages(locale).Contact;
    return createPageMetadata({ locale, pathname: "/contact", title: copy.metadataTitle, description: copy.metadataDescription });
}

import Contact from "@/domains/contact";

export default async function ContactPage({ params, searchParams }: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ obra?: string | string[] }>;
}) {
    const locale = await activateLocale(params);
    const { obra } = await searchParams;
    if (typeof obra === "string" && /^[a-z0-9_-]{1,160}$/i.test(obra)) {
        const artwork = (await getArtworkDetailCatalogue()).getArtworkBySlug(obra);
        if (artwork && isArtworkAvailable(artwork)) {
            return <Contact key={artwork.id} artworkTitle={localizeArtwork(artwork, locale).title} />;
        }
    }
    return <Contact />;
}
