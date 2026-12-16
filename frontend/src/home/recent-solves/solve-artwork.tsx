import Image from "next/image";
import type { problemTier } from "./solve-details";
import flames from "./solve-art-flames.module.css";
import luminous from "./solve-art-luminous.module.css";
import metals from "./solve-art-metals.module.css";

type TierFamily = ReturnType<typeof problemTier>["family"];

const tierArt = {
  bronze: { src: "/images/solve-art/bronze.webp" },
  silver: { src: "/images/solve-art/silver.webp" },
  gold: { className: luminous.art },
  platinum: { src: "/images/solve-art/platinum.webp" },
  diamond: { className: flames.art },
  ruby: { className: flames.art },
  unrated: { src: "/images/solve-art/unrated.webp" },
} satisfies Record<TierFamily, { readonly src: string } | { readonly className: string }>;

export function SolveArtwork({ tier, className }: { readonly tier: TierFamily; readonly className: string }) {
  const art = tierArt[tier];
  return <span className={`${className} ${"src" in art ? metals.art : art.className}`} data-art-tier={tier} aria-hidden="true">
    {"src" in art ? (
      <Image src={art.src} alt="" width={512} height={512} sizes="(max-width: 768px) 160px, 240px" draggable={false} />
    ) : <>
      <span data-art-layer="primary" />
      <span data-art-layer="secondary" />
      <span data-art-layer="detail" />
    </>}
  </span>;
}
