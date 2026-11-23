"use client";

import { ParticleBridge, type Caption } from "@/components/motion/particle-bridge";

/*
 * The two particle stories on the home page. Captions describe what is on screen; the only
 * product statements are the sites' own lines (taglines, "herbs kept whole", the pairing line).
 */

const GENESIS: Caption[] = [
  { kicker: "King Hydrogen", title: "It starts small.", line: "Hydrogen and oxygen: two elements." },
  { kicker: "King Hydrogen", title: "Two become one.", line: "Two hydrogens and one oxygen make a water molecule." },
  { kicker: "King Hydrogen", title: "The chemistry of life.", line: "Water is part of every living thing." },
  { kicker: "King Hydrogen", title: "Into water.", line: "Molecule by molecule, a single drop." },
  { kicker: "King Hydrogen", title: "Don't get watered down.", line: "Programmable hydrogen water." }, // the drop falls into King Hydrogen
];

/** Before Arcane Herb, just the flower: it unfolds, holds a moment, then drops into Arcane Herb. */
const INFUSION: Caption[] = [{ kicker: "Arcane Herb", title: "Small batch, carefully made.", line: "Pure herbs, pure healing." }];

/** Before King Hydrogen: atoms → water molecules → DNA → a drop that falls into King Hydrogen. */
export function GenesisStory() {
  // between AirGuard and King Hydrogen, which share one blue-white (and one navy in dark mode)
  return <ParticleBridge id="genesis" kind="genesis" carryDrop captions={GENESIS} glow="#7fb6ff" />;
}

/** Before Arcane Herb: the flower unfolds from a bud, holds, and drops into Arcane Herb (which opens where it lands). */
export function InfusionStory() {
  return (
    <ParticleBridge
      id="relay"
      kind="infusion"
      dropOnLeave
      bloom
      captions={INFUSION}
      beats={[0]}
      chapters={[3]}
      end={4.2}
      glow="#a6d6b4"
    />
  );
}
