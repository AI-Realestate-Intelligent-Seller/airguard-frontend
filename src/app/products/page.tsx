import type { Metadata } from "next";
import { Suspense } from "react";
import { productsMenu } from "@/data/products-menu";
import { QdduDetails } from "@/components/quantum-defense/qddu-details";
import { KingHydrogenRange } from "@/components/king-hydrogen/kh-range";
import { ArcaneHerbs } from "@/components/sections/arcane-herbs";
import { BookStore } from "@/components/sections/book-store";
import { ProductRunway } from "@/components/products/product-runway";
import { ModelLadder } from "@/components/products/model-ladder";
import { FitFinder } from "@/components/products/fit-finder";
import { CompareModels } from "@/components/products/compare-models";
import { FaqSection, ProductsCta } from "@/components/products/proof-faq-cta";
import { airguardModels, faqs } from "@/data/airguard-models";

const dentalTitle = "Compare Dental Aerosol Guards | AirGuard XP, MP, LT & CH";
const dentalDescription = "Compare AirGuard XP, MP, LT, and CH dental aerosol guards by suction connection, mounting, lighting, and imaging to find the right model for your practice.";

type Props = PageProps<"/products">;

async function selectedFamily(searchParams: Props["searchParams"]) {
  const { brand } = await searchParams;
  return productsMenu.find(column => column.id === brand) ?? productsMenu[0];
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const family = await selectedFamily(searchParams);
  const title = family.id === "airguard" ? dentalTitle : family.brand;
  const description = family.id === "airguard" ? dentalDescription : family.blurb;
  return {
    title,
    description,
    openGraph: { type: "website", title, description, siteName: "AirGuard Health" },
    twitter: { card: "summary", title, description },
  };
}

// Structured data for search: the four models and the FAQ answers shown on the page.
const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "AirGuard chairside protection models",
    itemListElement: airguardModels.map((m, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: m.name,
        description: m.value,
        image: m.image.src,
        brand: { "@type": "Brand", name: "AirGuard" },
        category: "Dental equipment",
      },
    })),
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
];

function AirGuardDetails() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
      />
      <ModelLadder />
      <CompareModels />
      <FitFinder />
      <FaqSection />
      <ProductsCta />
    </>
  );
}

async function ProductFamily({ searchParams }: Pick<Props, "searchParams">) {
  const { id } = await selectedFamily(searchParams);
  return (
    <>
      <ProductRunway key={id} brand={id} />
      {id === "airguard" && <AirGuardDetails />}
      {id === "quantum-defense" && <QdduDetails />}
      {id === "king-hydrogen" && <KingHydrogenRange />}
      {id === "arcane-herb" && <ArcaneHerbs />}
      {id === "book-store" && <BookStore film={false} />}
    </>
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="min-h-svh" aria-busy="true" />}>
      <ProductFamily searchParams={searchParams} />
    </Suspense>
  );
}
