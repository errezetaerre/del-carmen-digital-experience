import type { Artwork } from "@/domains/artworks/model/artwork";
import { localizeArtwork } from "@/i18n/artworkCopy";
import { useLocale } from "next-intl";
import ArtworkInfo from "./ArtworkInfo";
import HeroArtwork from "./HeroArtwork";
import HeroBrand from "./HeroBrand";
import HeroBackground from "./HeroBackground";
import HeroAtmosphere from "./HeroAtmosphere";
import HeroLighting from "./HeroLighting";
import styles from "./Hero.module.css";

export default function Hero({ artwork }: { artwork: Artwork | undefined }) {
  const locale = useLocale();
  const cover = artwork && localizeArtwork(artwork, locale);

  return (
    <section className={styles.hero} data-home-hero="">
      {cover && <HeroArtwork artwork={cover} />}
      <HeroBackground />
      <HeroAtmosphere />
      <HeroLighting />
      <div className={styles.composition}>
        <HeroBrand artwork={cover} />
        {cover && <ArtworkInfo artwork={cover} />}
      </div>
    </section>
  );
}
