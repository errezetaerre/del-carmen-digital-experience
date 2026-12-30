"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "@/i18n/navigation";
import type { Artwork } from "@/domains/artworks/model/artwork";
import { isArtworkAvailable } from "@/domains/artworks/presentation/getArtworkPresentation";
import { formatGalleryPrice, galleryPrice } from "@/domains/artworks/presentation/galleryPrice";
import styles from "./GalleryOffer.module.css";

function CartIcon() {
    return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor"
        strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden="true">
        <path d="M2 4h3l2.6 11.3h11.1l2.1-8.1H6"/><circle cx="9" cy="19" r="1.15"/><circle cx="18" cy="19" r="1.15"/>
    </svg>;
}

export function GalleryCartIcon() {
    const t = useTranslations("Navigation");
    const label = t("cartComingSoon");
    return <button type="button" className={styles.galleryCart} disabled data-gallery-cart="navigation"
        aria-label={label} title={label}>
        <CartIcon />
        <svg className={styles.clock} viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"
            fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round">
            <circle cx="8" cy="8" r="6.4" /><path d="M8 4.4V8l2.5 1.6" />
        </svg>
    </button>;
}

export function GalleryOffer({ artwork }: { artwork: Artwork }) {
    const art = useTranslations("Artwork");
    const nav = useTranslations("Navigation");
    const locale = useLocale();
    if (!isArtworkAvailable(artwork)) return null;
    const price = galleryPrice(artwork);
    return <span className={styles.galleryOffer} data-gallery-offer={artwork.slug}>
        {price && <span className={styles.galleryPriceRow}>
            <span className={styles.artworkPrice} data-gallery-price={artwork.slug}>{formatGalleryPrice(price, locale)}</span>
            <button type="button" className={styles.galleryPending} disabled data-gallery-cart="artwork"
                data-artwork-kinetic-ignore aria-label={nav("cartComingSoon")}>
                <CartIcon /><span>{nav("comingSoon")}</span>
            </button>
        </span>}
        <Link href={"/contact?obra=" + encodeURIComponent(artwork.slug)} prefetch={false}
            className={styles.quiet} data-artwork-kinetic-ignore>{art("inquire")}</Link>
    </span>;
}
