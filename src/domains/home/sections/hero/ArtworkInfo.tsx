import { useLocale, useTranslations } from "next-intl";
import type { ArtworkProps } from "@/domains/artworks/components/types";
import { getArtworkYear } from "@/domains/artworks/model/artworkDate";
import { artworkExperienceHref } from "@/domains/artworks/presentation/artworkExperience";
import { formatArtworkTechnique } from "@/i18n/artworkCopy";
import Link from "@/i18n/navigation";
import CoverArtworkBadge from "./CoverArtworkBadge";
import styles from "./Hero.module.css";

export default function ArtworkInfo({ artwork }: ArtworkProps) {
  const locale = useLocale();
  const t = useTranslations("Artwork");
  const { title, quote, slug, dimensions } = artwork;

  return (
    <article className={styles.card}>
      <CoverArtworkBadge artwork={artwork} />
      <h2>
        <Link
          href={artworkExperienceHref(slug, "", "standard")}
          aria-label={`${title} · ${t("viewDetails")}`}
        >
          {title}
          <span className={styles.arrow} aria-hidden="true">↗</span>
        </Link>
      </h2>
      {quote && <p className={styles.quote}>“{quote}”</p>}
      <div className={styles.meta}>
        <span>{formatArtworkTechnique(artwork, locale)}</span>
        <span>{getArtworkYear(artwork.date)}</span>
        <span>{dimensions.width} × {dimensions.height} {dimensions.unit}</span>
      </div>
    </article>
  );
}
