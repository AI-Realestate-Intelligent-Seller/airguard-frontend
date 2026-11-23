import type { Metadata } from "next";
import { ContactPage } from "@/components/company/company-pages";

const title = "Contact AirGuard Health | Quotes, Orders & Partnerships";
const description = "Contact AirGuard Health about product compatibility, quotes, orders, deliveries, or wholesale. Call (877) 412-3405 or email info@airguardhealth.com.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", title, description, siteName: "AirGuard Health" },
  twitter: { card: "summary", title, description },
};

export default function Page() {
  return <ContactPage />;
}
