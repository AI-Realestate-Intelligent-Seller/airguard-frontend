import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DetailHero } from "@/components/product-detail/detail-hero";
import { DetailCfd } from "@/components/product-detail/detail-cfd";
import { DetailTechnology } from "@/components/product-detail/detail-technology";
import { DetailClosing, DetailResearch } from "@/components/product-detail/detail-sections";
import { airguardModels, modelById, type ModelId } from "@/data/airguard-models";
import { cfdByModel, techTabs } from "@/data/airguard-technology";

export function generateStaticParams() {
  return airguardModels.map((m) => ({ model: m.id }));
}

const find = (slug: string) => (slug in modelById ? modelById[slug as ModelId] : null);

const researchCopy = {
  xp: {
    title: "AirGuard XP Research | Airflow and Chairside Imaging",
    description: "Explore AirGuard XP airflow simulations, HD camera and magnification documentation, and published studies on dental aerosols and splatter.",
    heading: "AirGuard XP research and technology",
    overview: "Explore the documented XP camera, magnification, display, and lighting features. The airflow views illustrate how suction is configured around a chairside shield. The published studies explain how dental spray is measured and how its sources are identified.",
  },
  mp: {
    title: "AirGuard MP Research | Airflow and LED Lighting",
    description: "Review AirGuard MP airflow simulations, dimmable LED lighting documentation, and published studies that explain dental aerosol and splatter measurement.",
    heading: "AirGuard MP airflow and lighting research",
    overview: "The MP airflow views show a shield used with extra-oral suction. The technology documentation explains how the LED strips and corner spotlights are configured. The published studies provide context on dental spray distribution under different setups.",
  },
  lt: {
    title: "AirGuard LT Research | Extra-Oral Suction and Airflow",
    description: "Explore AirGuard LT airflow simulations and see how the reusable shield fits into an existing extra-oral suction setup. Read related dental aerosol studies.",
    heading: "AirGuard LT airflow and suction research",
    overview: "AirGuard LT is a shield for an existing extra-oral suction system. Compare the modeled airflow with the LT installed and the separate hose-only view. The published studies explain how equipment setup can affect where spray settles.",
  },
  ch: {
    title: "AirGuard CH Research | Chair-Mounted Shield Design",
    description: "See how the AirGuard CH shield mounts to a dental chair and read published studies that provide context for physical barriers, dental aerosols, and splatter.",
    heading: "AirGuard CH shield design and research context",
    overview: "AirGuard CH uses a clamp and flexible arm to position a physical shield above the working area. The product documentation describes that mounting design. The published studies describe how dental aerosols and splatter are generated and measured.",
  },
} satisfies Record<ModelId, { title: string; description: string; heading: string; overview: string }>;

export async function generateMetadata({ params }: PageProps<"/scientific-research/[model]">): Promise<Metadata> {
  const m = find((await params).model);
  if (!m) return {};
  const { title, description } = researchCopy[m.id];
  return { title, description, openGraph: { type: "website", title, description, siteName: "AirGuard Health" }, twitter: { card: "summary", title, description } };
}

export default function Page({ params }: PageProps<"/scientific-research/[model]">) {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-[100svh] bg-[#f3f6fb] dark:bg-[#0b1322]" />}>
      <ModelResearch params={params} />
    </Suspense>
  );
}

async function ModelResearch({ params }: { params: PageProps<"/scientific-research/[model]">["params"] }) {
  const m = find((await params).model);
  if (!m) notFound();
  const hasTechnology = techTabs.some((tab) => tab.models.includes(m.id));
  const sections = [
    { href: "#research", label: "Sources and summaries" },
    ...(cfdByModel[m.id] ? [{ href: "#cfd", label: "Airflow simulations" }] : []),
    ...(hasTechnology ? [{ href: "#technology", label: "Technology" }] : []),
    { href: "/research", label: "All research" },
  ];
  return (
    <>
      <DetailHero id={m.id} crumb="Scientific research" next="#research" sectionLinks={sections} />
      <DetailResearch id={m.id} heading={researchCopy[m.id].heading} overview={researchCopy[m.id].overview} />
      <DetailCfd id={m.id} />
      <DetailTechnology id={m.id} />
      <DetailClosing id={m.id} />
    </>
  );
}
