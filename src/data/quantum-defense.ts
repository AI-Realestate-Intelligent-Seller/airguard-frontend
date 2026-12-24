import type { StaticImageData } from "next/image";
import studio from "../../public/images/site/quantum-defense/emp.webp";
import magnetSystem from "../../public/images/site/quantum-defense/qddu-magnet-system.webp";
import electromagnets from "../../public/images/site/quantum-defense/qddu-electromagnets.webp";
import empPort from "../../public/images/site/quantum-defense/qddu-emp-port.webp";
import pushButton from "../../public/images/site/quantum-defense/qddu-push-button.webp";
import handle from "../../public/images/site/quantum-defense/qddu-handle.webp";
import span from "../../public/images/site/quantum-defense/qddu-span.webp";
import knob from "../../public/images/site/quantum-defense/qddu-knob.webp";
import lab from "../../public/images/site/quantum-defense/qddu-lab.webp";
import waterGlass from "../../public/images/site/quantum-defense/qddu-water-glass.webp";
import pulse from "../../public/images/site/quantum-defense/qddu-pulse.webp";
import fieldVisualization from "../../public/images/site/quantum-defense/qddu-field-visualization.webp";
import unitAngle from "../../public/images/site/quantum-defense/qddu-unit-angle.webp";

/*
 * Quantum Dot Defense Unit (QDDU) content. Every visible line comes from one of these sources
 * (originals in /QDDU, not served):
 *   [O] Owner's product document, "Airguard Quantum tech enabled products details.docx"
 *   [V] Promo video (Video7.mp4), on-screen text; see QDDU_video_transcript.md
 *   [M] OSHA-funded training deck, Module 2 "What Workers Need to Know about Nanomaterial
 *       Toxicology" (grant SH-21008-10-60-F-48), served at /docs/osha-nanomaterial-toxicology-module-2.pptx
 *   [H] HDIAC, "Nanotechnology: The New Arms Race" (linked by the owner)
 * Pull force is attributed to each source. The 2×1×1 figure lacks units and
 * stays in the transcript. Proposed uses are separate from measured outcomes.
 * EMP and electric-field renders are visual reconstructions.
 * Frames are stills from the promo video, except unitAngle (owner's photo).
 */

export const QDDU_PATH = "/products/quantum-dot-defense";
export const QDDU_PROMO = { src: "/videos/qddu-promo.mp4", poster: "/videos/qddu-promo-poster.webp", duration: "1:23" };
export const OSHA_MODULE_HREF = "/docs/osha-nanomaterial-toxicology-module-2.pptx";
/** [O] The explainer the owner linked for the Zeeman effect. */
export const ZEEMAN_VIDEO_URL = "https://youtu.be/rj4bNb2Ps-U";

export const qdduQuoteHref = (type?: string) =>
  `/contact?product=quantum-defense${type ? `&type=${encodeURIComponent(type)}` : ""}#contact-form`;

export const qddu = {
  name: "Quantum Dot Defense Unit",
  code: "QDDU",
  role: "Electromagnetic defense platform",
  /** Hero statement, from [V] and [O]. */
  value:
    "QDDU combines a magnetic field with either a push-button electromagnetic pulse or an applied electric field. Explore the two configurations and watch the EMP model demonstration.",
  /** USD. null until a price is supplied: shown as "On request". */
  price: null as number | null,
  image: studio,
};

/** [O] Why the product exists. */
export const qdduMission = {
  eyebrow: "Our goal",
  goal: "Find out how strong magnetic and electric fields act on nanoscale materials, and whether that can help protect water and electronics.",
};

/** [M] What the federally funded training module says, close to its wording. */
export const exposureRoutes: { route: string; finding: string }[] = [
  { route: "Inhalation", finding: "Airborne nanoparticles can be inhaled and deposit in the respiratory tract. Inhaled particles may enter the bloodstream and travel to other organs." },
  { route: "Skin", finding: "The module describes a study in pig skin. It reports limited and conflicting evidence on skin penetration and gives no equivalent timeline for humans." },
  { route: "Ingestion", finding: "Ingestion is a viable route of exposure. Ingested nanoparticles can move from the gut to other organ systems." },
];

/** [V] How the EMP model is used, covering every part the promo video calls out. */
export type QdduStep = {
  id: string;
  title: string;
  line: string;
  points: string[];
  image: StaticImageData;
  alt: string;
  detail: { image: StaticImageData; alt: string };
};
export const qdduSteps: QdduStep[] = [
  {
    id: "opening",
    title: "Set the opening",
    line: "Turn the precision knob to move the two housings closer together or further apart. They open wide enough for a cup, a bottle or a section of pipe.",
    points: ["Materials up to 185 mm wide", "Adjustable magnet spacing", "Controlled magnetic field tuning"],
    image: span,
    alt: "QDDU held up in a lab with its housings opened to the full span",
    detail: { image: knob, alt: "A gloved hand turning the knurled spacing knob on the end of the lead screw" },
  },
  {
    id: "sample",
    title: "Place the sample",
    line: "The material sits between two neodymium magnet housings that face each other across the opening.",
    points: ["Dual neodymium magnet system", "Over 300 lb pull force", "N42 high-grade magnetic core"],
    image: waterGlass,
    alt: "A gloved hand placing a glass of water between the two QDDU housings",
    detail: { image: magnetSystem, alt: "QDDU on a turntable, showing its two black magnet housings joined by a lead screw and handle" },
  },
  {
    id: "pulse",
    title: "Press the button",
    line: "One touch activates the EMP pulse. Electromagnets inside each housing add a switchable field to the permanent magnets.",
    points: ["One-touch EMP pulse", "Dual 12 V electromagnets", "11 lb magnetic force"],
    image: pulse,
    alt: "A gloved finger pressing the push-button on a QDDU housing beside a glass of water",
    detail: { image: pushButton, alt: "The illuminated metal push-button on the side of a QDDU housing" },
  },
  {
    id: "carry",
    title: "Carry it, recharge it",
    line: "A ridged bridge handle carries the unit in one hand and keeps the housings aligned. A port on each housing recharges the batteries.",
    points: ["Comfortable one-hand operation", "1500 mAh Li-Po batteries", "One charging port per housing"],
    image: handle,
    alt: "A gloved hand lifting QDDU by its ridged handle",
    detail: { image: empPort, alt: "Close-up of the round multi-pin charging port on top of a QDDU housing" },
  },
];

/** [V] The figures worth remembering. */
export const qdduNumbers: { before?: string; value: number; unit: string; label: string }[] = [
  { before: "Over", value: 300, unit: "lb", label: "Pull force, as listed in the promo" },
  { before: "Up to", value: 185, unit: "mm", label: "Opening between the housings" },
  { value: 12, unit: "V", label: "Dual electromagnets" },
  { value: 1500, unit: "mAh", label: "Rechargeable Li-Po batteries" },
];

/** [V] and [O] Specification list. */
export const qdduSpecs: { label: string; value: string }[] = [
  { label: "Permanent magnets", value: "Dual neodymium magnet system · N42 high-grade magnetic core" },
  { label: "Pull force", value: "The promo lists over 300 lb. The inventor reports over 350 lb. Confirm the rating for your model before ordering." },
  { label: "Electromagnets", value: "Dual 12 V electromagnets · 11 lb magnetic force" },
  { label: "Pulse", value: "One-touch push-button EMP pulse (EMP model)" },
  { label: "Power", value: "1500 mAh Li-Po batteries, rechargeable through the charging ports" },
  { label: "Treatment span", value: "Accommodates materials up to 185 mm (7.3 in) wide" },
  { label: "Field tuning", value: "Precision knob for adjustable magnet spacing" },
  { label: "Handling", value: "Ergonomic handle for one-hand operation" },
];

/** [O] "in one model, an EMP pulse; another model uses an electric field". */
export const qdduModels: { id: string; name: string; field: string; shown: boolean }[] = [
  { id: "emp", name: "QDDU · EMP model", field: "Magnetic field + EMP pulse", shown: true },
  { id: "electric-field", name: "QDDU · Electric-field model", field: "Magnetic field + electric field", shown: false },
];

/** [V] and [O] The models against each other. `open`: no figure supplied for the electric-field model yet. */
export const qdduCompareRows: { label: string; emp: string; electric: string; open?: boolean }[] = [
  { label: "How it is applied", emp: "One-touch push-button, from dual 12 V electromagnets", electric: "Across the treatment span" },
  { label: "Magnetic field", emp: "Dual N42 neodymium magnets", electric: "Included, details on request" },
  { label: "Opening", emp: "Up to 185 mm (7.3 in)", electric: "On request", open: true },
  { label: "Power", emp: "1500 mAh Li-Po batteries", electric: "On request", open: true },
  { label: "Where to see it", emp: "Promo video and 3D model", electric: "3D concept" },
];

/** [O] The physics the owner names. Definitions are standard physics. */
export const qdduPhysics: { id: "zeeman" | "stark"; name: string; field: string; line: string }[] = [
  {
    id: "zeeman",
    name: "Zeeman effect",
    field: "Magnetic field",
    line: "A magnetic field splits the energy levels of electrons in atoms and materials into several closely spaced levels (Zeeman splitting), changing how they absorb and emit energy.",
  },
  {
    id: "stark",
    name: "Stark effect",
    field: "Electric field",
    line: "An electric field can shift or split the spectral lines of atoms and molecules.",
  },
];

/** [V] and [O] Where QDDU may be applied. Worded as design intent. */
export const qdduApplications: { id: string; title: string; line: string; source: string; image: StaticImageData; alt: string }[] = [
  {
    id: "water",
    title: "Water",
    line: "The demonstration places a glass of water between the housings. We aim to investigate whether the device can reduce metallic particles from aging pipes or change water properties.",
    source: "Promo video · product document",
    image: waterGlass,
    alt: "A gloved hand placing a glass of water between the two QDDU housings",
  },
  {
    id: "nanomaterials",
    title: "Nanomaterials",
    line: "We want to measure how quantum dots respond to the fields in the unit. A change in optical properties alone would not establish that particles are safe or have been removed.",
    source: "Promo video · product document",
    image: electromagnets,
    alt: "Close-up of a QDDU housing and the brass-bushed lead screw",
  },
  {
    id: "electronics",
    title: "Electronics, communications and AI",
    line: "We propose studying whether the unit could protect microchips, communications equipment and AI hardware against interference. Protection against quantum weapons has not been demonstrated.",
    source: "Product document",
    image: empPort,
    alt: "Close-up of the round multi-pin charging port on top of a QDDU housing",
  },
];

/** The lab still, the video's field animation and the owner's photos of the unit. */
export const qdduPhotos = {
  lab: { image: lab, alt: "A researcher in a lab coat holding QDDU by its handle" },
  field: { image: fieldVisualization, alt: "Illustration of field lines around a glass of water" },
  unitAngle: { image: unitAngle, alt: "QDDU unit seen from above at an angle, showing the ports on top of each housing" },
};

/** Sources, in the same shape as the AirGuard Evidence Register so <EvidenceCard> can show them. */
export const qdduEvidence: { id: string; source: string; type: string; kind: "documentation" | "literature"; finding: string; supports: string; notProven: string; url: string; cta: string; external: boolean }[] = [
  {
    id: "osha-nano-module-2",
    source: "What Workers Need to Know about Nanomaterial Toxicology (Module 2)",
    type: "OSHA-funded training course · Kristen M. Kulinowski, Ph.D.",
    kind: "literature",
    finding: "Produced under OSHA grant SH-21008-10-60-F-48. Reviews how nanoparticles enter the body by inhalation, through skin and by ingestion, and the hazards reported for specific nanomaterials, including quantum dots.",
    supports: "Some nanoparticles, including quantum dots, can be inhaled, ingested or penetrate skin, and can travel through the body. It makes sense to control exposure where hazard data show unwanted effects or hazards are unknown.",
    notProven: "QDDU performance. The module notes that much of the research was done in cell cultures and animals, and that available data are limited and often conflict.",
    url: OSHA_MODULE_HREF,
    cta: "Download the module (PPTX)",
    external: false,
  },
  {
    id: "hdiac-arms-race",
    source: "Nanotechnology: The New Arms Race",
    type: "HDIAC Journal (U.S. DoD Information Analysis Center)",
    kind: "literature",
    finding: "Discusses the dual-use potential of nanotechnology, quoting Adm. David Jeremiah (1995) that military applications of molecular manufacturing could change the balance of power more than nuclear weapons, and outlines possible future nanoweapon categories.",
    supports: "Why nanotechnology countermeasures are an area of defense interest.",
    notProven: "That such weapons are in use, or QDDU performance against them.",
    url: "https://hdiac.dtic.mil/articles/nanotechnology-the-new-arms-race/",
    cta: "Read the article",
    external: true,
  },
  {
    id: "qddu-promo",
    source: "QDDU promo video",
    type: "Company product source",
    kind: "documentation",
    finding: "Shows the EMP model's parts, controls and specifications, and a demonstration with a glass of water.",
    supports: "The hardware, specifications and intended uses listed on this page.",
    notProven: "Measured contaminant reduction or nanomaterial neutralization. The field animation is an illustration.",
    url: "#promo",
    cta: "Watch the video",
    external: false,
  },
];

/** Shown under the research. Product-specific results are to come. */
export const qdduTestingNote =
  "The available materials provide no product-specific test results for water safety, nanomaterial neutralization, health protection or electronic performance.";

export const qdduFaqs: { q: string; a: string }[] = [
  { q: "What does QDDU do?", a: "QDDU surrounds a material placed between its two housings with a strong magnetic field and, on the EMP model, a push-button EMP pulse. It is designed to act on metal particles and engineered nanomaterials such as quantum dots." },
  { q: "What is the difference between the two models?", a: "Both use a magnetic field. The EMP model adds a push-button EMP pulse from dual 12 V electromagnets. The electric-field model applies an electric field across the treatment span instead." },
  { q: "How large an item fits in the unit?", a: "The EMP model accommodates materials up to 185 mm (about 7.3 in) wide. Turn the precision knob to set the spacing." },
  { q: "How is it powered?", a: "The EMP model runs on 1500 mAh Li-Po batteries, recharged through the charging ports on the housings." },
  { q: "Is it safe to handle?", a: "The neodymium magnets are very strong (over 300 lb pull force). Keep fingers clear when closing the housings, and keep the unit away from pacemakers and other implanted medical devices, credit cards and magnetic storage." },
  { q: "How do I order?", a: "Request a quote and our team will contact you about pricing, availability and which model fits your application. You can also call 877-412-3405." },
];
