import { useTranslations } from "next-intl";
import { brand } from "@/config/brand";
import type { Artwork } from "@/domains/artworks/model/artwork";
import { LinkButton } from "@/shared/ui/button";
import styles from "./Hero.module.css";

export default function HeroBrand({ artwork }: { artwork: Artwork | undefined }) {
  const t = useTranslations("Home");
  const heroHref = artwork?.seriesId
    ? `/series/${artwork.seriesId}?artwork=${encodeURIComponent(artwork.slug)}`
    : "/collections";

  return (
    <>
      <div className={styles.brand}>
        <h1>{brand.name}</h1>
        <p>{t("taglineFirst")} <span>{t("taglineSecond")}</span></p>
      </div>
      <div className={styles.actions}>
        <LinkButton href={heroHref} variant="bronzeUnderline">
          {t("exploreCollection")}
        </LinkButton>
        <div aria-hidden="true" className={styles.scroll}>{t("scroll")}</div>
      </div>
    </>
  );
}
