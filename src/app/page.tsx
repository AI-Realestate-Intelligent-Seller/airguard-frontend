import type { Metadata } from "next";
import { PageInteractions } from "@/components/motion/page-interactions";
import { Hero } from "@/components/sections/hero";
import { FamilyStory } from "@/components/sections/family-story";
import { OurWorldStage } from "@/components/sections/our-world-stage";
import { AirGuard3D } from "@/components/sections/airguard-3d";
import { Aurora3D } from "@/components/sections/aurora-3d";
import { BookStore } from "@/components/sections/book-store";
import { ArcaneHerbs } from "@/components/sections/arcane-herbs";
import { GetInTouch } from "@/components/sections/get-in-touch";
import { Handoff } from "@/components/motion/handoff";
import { GenesisStory, InfusionStory } from "@/components/motion/stories";
import { DropReveal, SeedReveal } from "@/components/motion/liquid-reveal";

const title = "AirGuard Health | Dental Aerosol Guards & Wellness";
const description = "Compare AirGuard dental aerosol guards for chairside use and explore King Hydrogen water systems, Arcane Herb blends, and Orrington Publishing.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", title, description, siteName: "AirGuard Health" },
  twitter: { card: "summary", title, description },
};

export default function Home() {
  return (
    <>
      <PageInteractions />
      <Hero />
      {/* The Journey opens through the hero's wheel, then the four brands (Our World) open over it */}
      <FamilyStory />
      <OurWorldStage />
      {/* Health, then wellness: a glass curtain sweeps across with the link between them, then off over the next section (Handoff) */}
      <Handoff
        eyebrow="AirGuard Health"
        from="Health"
        to="Wellness"
        accent="#8cc8f0"
        accentInk="#2f6fb0"
        line="Explore King Hydrogen water distillers and hydrogen-water systems."
        next={
          <>
            {/* Before King Hydrogen (plays by itself): atoms → water molecules → DNA → a drop that falls into King Hydrogen */}
            <GenesisStory />
            {/* King Hydrogen opens in ripples from where the drop lands */}
            <DropReveal>
              <Aurora3D />
            </DropReveal>
            {/* King Hydrogen → Arcane Herb (plays by itself): seeds emerge from the centre, swirl, steep and bloom, then drop into Arcane Herb */}
            <InfusionStory />
            <Handoff
              eyebrow="Orrington Publishing"
              from="Wellness"
              to="Knowledge"
              accent="#e6c68e"
              accentInk="#8a6a35"
              line="Browse books and audiobooks on water, nutrition, and wellbeing."
              next={<BookStore />}
            >
              {/* Arcane Herb opens from where the seeds drop in */}
              <SeedReveal>
                <ArcaneHerbs />
              </SeedReveal>
            </Handoff>
          </>
        }
      >
        <AirGuard3D />
      </Handoff>
      {/* Get in touch, over the team photo */}
      <GetInTouch />
    </>
  );
}
