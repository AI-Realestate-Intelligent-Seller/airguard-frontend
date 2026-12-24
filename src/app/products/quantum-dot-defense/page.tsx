import type { Metadata } from "next";
import { QdduHero } from "@/components/quantum-defense/qddu-hero";
import { QdduDetails } from "@/components/quantum-defense/qddu-details";
import { QDDU_PATH } from "@/data/quantum-defense";

/*
 * The Quantum Dot Defense Unit (QDDU). A static segment, so it takes precedence over
 * /products/[model] (the four AirGuard models). Content: data/quantum-defense.ts.
 */
const title = "Quantum Dot Defense Unit (QDDU) | Electromagnetic Nanotechnology Defense";
const description =
  "Explore the Quantum Dot Defense Unit: a dual neodymium magnet system with a push-button EMP pulse or an electric field, an adjustable 185 mm span, and its promo video.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: QDDU_PATH },
  openGraph: { type: "website", title, description, siteName: "AirGuard Health" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return (
    <>
      <QdduHero />
      <QdduDetails />
    </>
  );
}
