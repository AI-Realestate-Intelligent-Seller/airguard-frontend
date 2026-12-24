import { QdduCompare } from "./qddu-compare";
import { QdduStory } from "./qddu-story";
import { QdduApplications } from "./qddu-applications";
import { QdduMission } from "./qddu-goal";
import { QdduClosing, QdduFaqs, QdduPromo, QdduResearch } from "./qddu-sections";
import { QdduSpecs } from "./qddu-specs";
import { QdduTechnology } from "./qddu-technology";
import { QDDU_PROMO, qddu, qdduFaqs } from "@/data/quantum-defense";

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Product",
    name: qddu.name,
    alternateName: qddu.code,
    description: qddu.value,
    image: qddu.image.src,
    brand: { "@type": "Brand", name: "AirGuard Health" },
    subjectOf: {
      "@type": "VideoObject",
      name: "Quantum Dot Defense Unit promo video",
      description: "A walk around the QDDU EMP model, from the magnet system to the push-button pulse.",
      contentUrl: QDDU_PROMO.src,
      thumbnailUrl: QDDU_PROMO.poster,
      duration: "PT1M23S",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qdduFaqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
];

export function QdduDetails() {
  return (
    <div className="qddu-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <QdduCompare />
      <QdduMission />
      <QdduStory />
      <QdduPromo />
      <QdduTechnology />
      <QdduApplications />
      <QdduSpecs />
      <QdduResearch />
      <QdduFaqs />
      <QdduClosing />
    </div>
  );
}
