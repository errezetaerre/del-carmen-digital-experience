import type { Artwork, ArtworkPrice } from "../model/artwork";
import { isArtworkAvailable } from "./getArtworkPresentation";

// Only the public amount and currency may appear on an eligible artwork view.
export function galleryPrice(work: Artwork): ArtworkPrice | undefined {
    const price = work.price;
    if (!isArtworkAvailable(work) || !price || (price.currency !== "USD" && price.currency !== "CRC")) return;
    const cents = Math.round(price.amount * 100);
    if (!Number.isSafeInteger(cents) || cents <= 0 || cents / 100 !== price.amount) return;
    return { currency: price.currency, amount: price.amount };
}

export function formatGalleryPrice(price: ArtworkPrice, locale: string) {
    return new Intl.NumberFormat(locale === "es" ? "es-CR" : "en-US", {
        style: "currency", currency: price.currency, currencyDisplay: "code",
        minimumFractionDigits: 0, maximumFractionDigits: 2,
    }).format(price.amount);
}
