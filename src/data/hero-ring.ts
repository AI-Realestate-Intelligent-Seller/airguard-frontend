import type { StaticImageData } from "next/image";
import xp from "../../public/images/site/ring/xp.webp";
import mp from "../../public/images/site/ring/mp.webp";
import lt from "../../public/images/site/ring/lt.webp";
import ch from "../../public/images/site/ring/ch.webp";
import aurora from "../../public/images/site/ring/aurora.webp";
import monarch from "../../public/images/site/ring/monarch.webp";
import founder from "../../public/images/site/ring/founder.webp";
import simplestill from "../../public/images/site/ring/simplestill.webp";
import kingGuard from "../../public/images/site/ring/king-guard.webp";
import reishi from "../../public/images/site/ring/reishi.webp";
import relaxing from "../../public/images/site/ring/relaxing.webp";
import liquidAssets from "../../public/images/site/books/featured/liquid-assets.webp";
import greatKing from "../../public/images/site/books/featured/the-great-king.webp";
import treintaDias from "../../public/images/site/books/featured/30-dias.webp";

/**
 * The hero ring: one card per product the site presents, all in the same studio style.
 * Product shots are trimmed copies in public/images/site/ring (made from the product photos
 * used across the site); books show their covers.
 * - brand sets the card's accent and surface: AirGuard, King Hydrogen, Arcane Herb, Orrington Publishing.
 */
export type RingBrand = "airguard" | "king-hydrogen" | "arcane-herb" | "books";

export type RingCard = {
  id: string;
  brand: RingBrand;
  src: StaticImageData;
  title: string;
  /** A short line under the name (from the product menu). */
  note: string;
  /** A sentence for the card's preview, taken from the site's own product copy. */
  description: string;
  href: string;
};

export const ringBrandLabel: Record<RingBrand, string> = {
  airguard: "AirGuard",
  "king-hydrogen": "King Hydrogen",
  "arcane-herb": "Arcane Herb",
  books: "Orrington Publishing",
};

export const ringCards: RingCard[] = [
  { id: "xp", brand: "airguard", src: xp, title: "AirGuard™ XP", note: "Flagship", description: "AirGuard XP combines a chairside aerosol shield with built-in lighting, magnification, and an HD camera. Its attachment cuff connects to a compatible extra-oral suction system.", href: "/products/xp" },
  { id: "aurora", brand: "king-hydrogen", src: aurora, title: "Aurora Edition", note: "Illuminated glass", description: "Matte-black steel, an etched glass jar lit blue from above, a brass spigot and machined controls.", href: "/#aurora-3d" },
  { id: "liquid-assets", brand: "books", src: liquidAssets, title: "Liquid Assets", note: "Dr. James Orrington", description: "How to make money by drinking water, a book by Dr. James Orrington from Orrington Publishing.", href: "/#book-store" },
  { id: "reishi", brand: "arcane-herb", src: reishi, title: "Reishi Tonic", note: "Herbal blend · 7 sachets", description: "An Arcane Herb botanical tea blend inspired by traditional Chinese formulas, in seven resealable sachets for steeping.", href: "/#arcane-herbs" },
  { id: "mp", brand: "airguard", src: mp, title: "AirGuard™ MP", note: "Everyday operatory", description: "AirGuard MP pairs an adjustable chairside shield and built-in LED lighting with a connection for extra-oral suction.", href: "/products/mp" },
  { id: "monarch", brand: "king-hydrogen", src: monarch, title: "The Monarch", note: "Full-spectrum flagship", description: "The bay becomes a column of full-spectrum light behind two honeycomb grilles, under the same controls.", href: "/#aurora-3d" },
  { id: "lt", brand: "airguard", src: lt, title: "AirGuard™ LT", note: "Lightweight", description: "AirGuard LT is a reusable curved shield for practices that already use an extra-oral suction unit.", href: "/products/lt" },
  { id: "founder", brand: "king-hydrogen", src: founder, title: "Founder Edition", note: "The original numbered run", description: "The same matte-black cabinet and crest, with a clear etched jar and a gold spigot.", href: "/#aurora-3d" },
  { id: "great-king", brand: "books", src: greatKing, title: "The Great King", note: "Special edition", description: "The Great King: King Hydrogen, special edition, by Dr. James Orrington from Orrington Publishing.", href: "/#book-store" },
  { id: "ch", brand: "airguard", src: ch, title: "AirGuard™ CH", note: "Compact", description: "AirGuard CH is a reusable chairside shield with a flexible arm and a clamp for compatible dental chairs or work surfaces.", href: "/products/ch" },
  { id: "simplestill", brand: "king-hydrogen", src: simplestill, title: "SimpleStill", note: "Water distillation", description: "A brushed stainless cabinet with a plain door, a simple switch and a jar with a blue screw lid.", href: "/#aurora-3d" },
  { id: "relaxing", brand: "arcane-herb", src: relaxing, title: "Relaxing", note: "Herbal blend · 7 sachets", description: "An Arcane Herb botanical tea blend inspired by traditional Chinese formulas, in seven resealable sachets for steeping.", href: "/#arcane-herbs" },
  { id: "king-guard", brand: "king-hydrogen", src: kingGuard, title: "King Guard", note: "Demo render", description: "A gunmetal cabinet whose door reports its own state: a status light glows green when closed and amber when open. Illustrative model.", href: "/#aurora-3d" },
  { id: "30-dias", brand: "books", src: treintaDias, title: "30 Días", note: "Edición en español", description: "The Spanish edition of 30 Days: Guarantee you will improve, by Dr. James Orrington.", href: "/#book-store" },
];
