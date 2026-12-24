/*
 * The King Hydrogen editions: the copy shown with each on the home page (sections/aurora-3d.tsx) and
 * on /products?brand=king-hydrogen. The products page's 3D models are in three/king-hydrogen-scene.ts.
 */

export type EditionId = "aurora" | "founder" | "monarch" | "simplestill" | "kingguard";

/** The editions: names and notes as in the products menu; the rest describes each product photo. */
export const EDITIONS: {
  id: EditionId;
  /** Name in the products menu and the contact form. */
  name: string;
  short: string;
  note: string;
  copy: string;
  /** Parts this edition doesn't have (no label for them). */
  hidden: string[];
  rename?: Record<string, { name: string; line: string }>;
  highlights: { k: string; v: string }[];
}[] = [
  {
    id: "aurora",
    name: "Aurora Edition",
    short: "Aurora",
    note: "Illuminated glass, engraved crest",
    copy: "Matte-black steel, an etched glass jar lit blue from above, a brass spigot and machined controls.",
    hidden: [],
    highlights: [
      { k: "Etched glass jar", v: "Clear water, rising bubbles" },
      { k: "Brass spigot", v: "Pour straight from the unit" },
      { k: "Rotary controls", v: "M, Timer, S and Bluetooth®" },
    ],
  },
  {
    id: "founder",
    name: "Founder Edition",
    short: "Founder",
    note: "The original numbered run",
    copy: "The same matte-black cabinet and crest, with a clear etched jar and a gold spigot.",
    hidden: [],
    rename: { jar: { name: "Etched glass jar", line: "Clear threaded glass." }, spigot: { name: "Gold spigot", line: "Lever valve and pour spout." } },
    highlights: [
      { k: "Etched glass jar", v: "Clear glass, rising bubbles" },
      { k: "Gold spigot", v: "Pour straight from the unit" },
      { k: "Rotary controls", v: "M, Timer, S and Bluetooth®" },
    ],
  },
  {
    id: "monarch",
    name: "The Monarch",
    short: "Monarch",
    note: "Full-spectrum flagship",
    copy: "The bay becomes a column of full-spectrum light behind two honeycomb grilles, under the same controls.",
    hidden: ["jar", "spigot"],
    highlights: [
      { k: "Full-spectrum bay", v: "Bars of colour behind the grilles" },
      { k: "Honeycomb grilles", v: "Two round grilles" },
      { k: "Rotary controls", v: "M, Timer, S and Bluetooth®" },
    ],
  },
  {
    id: "simplestill",
    name: "SimpleStill",
    short: "SimpleStill",
    note: "Practical dental water distillation",
    copy: "A brushed stainless cabinet with a plain door, a simple switch and a jar with a blue screw lid.",
    hidden: ["dial", "buttons"],
    rename: {
      door: { name: "Cabinet door", line: "Plain brushed-steel door." },
      jar: { name: "Lidded jar", line: "Clear jar with a blue screw lid." },
      spigot: { name: "Spigot", line: "White pour spout." },
    },
    highlights: [
      { k: "Stainless cabinet", v: "Brushed steel throughout" },
      { k: "Lidded jar", v: "Blue screw lid, front spout" },
      { k: "Simple switch", v: "One switch on the front" },
    ],
  },
  {
    id: "kingguard",
    name: "King’s Guard",
    short: "King’s Guard",
    note: "Interactive door-state experience",
    copy: "A mirror-polished gold cabinet with two full doors: the crest on the left, large line artwork on the right.",
    hidden: ["handle"],
    // (its artwork and latch take the places of the jar and the spigot: see KINGS_GUARD_PARTS in aurora-scene.ts)
    rename: {
      jar: { name: "Door artwork", line: "Line artwork across the right door." },
      spigot: { name: "Gold latch", line: "Recessed latch on the crest door." },
      buttons: { name: "Power & Start/Stop", line: "Smoked power switch, gold start button." },
      vents: { name: "Cooling louvers", line: "Slotted front vents." },
      fan: { name: "Exhaust fan", line: "Gold ring grille on top." },
    },
    highlights: [
      { k: "Mirror-polished gold", v: "Across the whole cabinet" },
      { k: "Two full doors", v: "Crest left, artwork right" },
      { k: "Rotary dial", v: "Spun-gold finish" },
    ],
  },
];

/** The edition at the front of the products page's ring, or open there in 3D. */
export const editionHref = (id: EditionId, in3d = false) => `/products?brand=king-hydrogen&edition=${id}${in3d ? "&view=3d" : ""}`;
export const enquireHref = (name: string) => `/contact?product=king-hydrogen&type=${encodeURIComponent(name)}`;
