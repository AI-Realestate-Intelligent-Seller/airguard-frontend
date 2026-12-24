import type { StaticImageData } from "next/image";
import { arcaneHerbTeas, featuredArcaneHerbTeas } from "./arcane-herb-products";
import t03 from "../../public/images/site/arcane-herb/ring/t03.webp";
import t05 from "../../public/images/site/arcane-herb/ring/t05.webp";
import t19 from "../../public/images/site/arcane-herb/ring/t19.webp";
import t20 from "../../public/images/site/arcane-herb/ring/t20.webp";
import t22 from "../../public/images/site/arcane-herb/ring/t22.webp";
import t26 from "../../public/images/site/arcane-herb/ring/t26.webp";
import t27 from "../../public/images/site/arcane-herb/ring/t27.webp";
import t33 from "../../public/images/site/arcane-herb/ring/t33.webp";

/*
 * The featured blends as they stand on the products page's ring: the pack cut out of its photo, and
 * the herbs copied from that pack's label ("Supplement Facts"), in the label's order and words.
 */
const PACKS: Record<string, { image: StaticImageData; herbs: string[] }> = {
  T03: { image: t03, herbs: ["Spirit Poria", "Longan Aril", "Roasted Jujube", "Fo-ti Stem", "Silk Tree Flower", "Chinese Salvia Root", "Grass-leaf Sweetflag Rhizome", "Lily Bulb", "American Ginseng Root", "Biota Seed", "Licorice Root", "Ligustrum Fruit", "Ophiopogon Root Tuber", "Schisandra Fruit"] },
  T05: { image: t05, herbs: ["Yin-chen Wormwood", "Bupleurum Root", "Poria Cocos", "American Ginseng Root", "Baby Chrysanthemum Flower", "Burdock Root", "Finger Citron Fruit", "Goji Berry", "Hawthorn Fruit", "Chinese White Peony Root", "Licorice Root", "Tangerine Peel"] },
  T19: { image: t19, herbs: ["Astragalus Root", "Bai-zhu Atractylodes Rhizome", "Honeysuckle Flower", "Tangerine Peel", "Phragmites Rhizome", "White Mulberry Leaf"] },
  T20: { image: t20, herbs: ["American Ginseng Root", "Astragalus Root", "Rhodiola Root", "Ashwagandha Root", "Eleuthero Root", "Goji Berry", "Lion's Mane Mushroom", "Maca Root", "Reishi Mushroom", "Schisandra Fruit"] },
  T22: { image: t22, herbs: ["Poria Cocos", "Prepared Gardenia Fruit", "Bupleurum Root", "Chinese Angelica Root", "Chinese White Peony Root", "Roasted Bai-zhu Atractylodes Rhizome", "Tree Peony Root Bark", "Honey-roasted Licorice Root", "Chinese Mint"] },
  T26: { image: t26, herbs: ["Burdock Root", "Sickle-pod Senna Seed", "Astragalus Root", "Dandelion", "Hawthorn Fruit", "Baby Chrysanthemum Flower", "Licorice Root"] },
  T27: { image: t27, herbs: ["Spirit Poria", "Bupleurum Root", "Curcuma Root Tuber", "Grass-leaf Sweetflag Rhizome", "Polygala Root", "Sharp-leaf Galangal Fruit", "Chinese Angelica Root", "Honey-roasted Licorice Root", "Roasted Jujube", "Schisandra Fruit"] },
  T33: { image: t33, herbs: ["Poria Cocos", "Bai-zhu Atractylodes Rhizome", "Patchouli Aboveground Parts", "Prepared Pinellia Rhizome", "Betelnut Palm Husk", "Dried Ginger", "Fragrant Angelica Root", "Magnolia Bark", "Perilla Leaf", "Tangerine Peel", "Licorice Root"] },
};

export type RingBlend = { id: string; code: string; name: string; image: StaticImageData; herbs: string[] };

export const ringBlends: RingBlend[] = featuredArcaneHerbTeas.map(({ code, name }) => {
  const pack = PACKS[code];
  if (!pack) throw new Error(`No ring picture for Arcane Herb blend ${code}`);
  return { id: code, code, name, ...pack };
});

export const blendCount = arcaneHerbTeas.length;
/** The contact form with this blend chosen (its names there: data/contact-products.ts). */
export const askAboutBlend = (blend: RingBlend) => `/contact?product=arcane-herb&type=${encodeURIComponent(`${blend.code} · ${blend.name}`)}`;
