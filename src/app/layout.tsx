import type { Metadata } from "next";
import { Oxanium, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const sans = Oxanium({ variable: "--font-ui", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "pzserver-control",
  description: "Project Zomboid server controls.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={"dark " + sans.variable + " " + mono.variable}>
    <body><Providers>{children}</Providers></body>
  </html>;
}
