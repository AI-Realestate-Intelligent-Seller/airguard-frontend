import type { Metadata } from "next";
import { AboutPage } from "@/components/company/company-pages";

const title = "About AirGuard Health | Dental Aerosol Guard Design";
const description = "Learn how dentist Dr. James Orrington II developed the AirGuard LT and worked with Beyond Design to refine a chairside aerosol guard for dental practices.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", title, description, siteName: "AirGuard Health" },
  twitter: { card: "summary", title, description },
};

export default function Page() {
  return <AboutPage />;
}
