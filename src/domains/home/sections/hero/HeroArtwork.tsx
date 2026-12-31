import { getImageProps } from "next/image";
import type { ArtworkProps } from "@/domains/artworks/components/types";
import styles from "./Hero.module.css";

export default function HeroArtwork({ artwork }: ArtworkProps) {
  const { primary, heroLandscape = primary, heroPortrait = primary } = artwork.images;
  const common = { alt: primary.alt, fill: true, sizes: "100vw" };
  const { props: portrait } = getImageProps({ ...common, src: heroPortrait.src });
  const { props: landscape } = getImageProps({
    ...common,
    src: heroLandscape.src,
    fetchPriority: "high",
    loading: "eager",
  });

  // A single picture lets the browser choose one composition before downloading.
  return (
    <picture className={styles.artwork}>
      <source
        media="(orientation: portrait)"
        sizes={portrait.sizes}
        srcSet={portrait.srcSet ?? portrait.src}
      />
      <img {...landscape} alt={primary.alt} />
    </picture>
  );
}
