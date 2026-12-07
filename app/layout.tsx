import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { TransitionProvider } from "@/components/Transition";
import { Intro } from "@/components/Intro";

export const metadata: Metadata = {
  title: "Bounce HealthOS – Scooter Health Card (demo MVP)",
  description: "Concept demo: lifetime health card, AI service-log agent and failure prediction for a 200-scooter rental fleet. Synthetic data.",
};
export const viewport: Viewport = { themeColor: "#06080c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <TransitionProvider>
          <Intro />
          <Shell>{children}</Shell>
        </TransitionProvider>
      </body>
    </html>
  );
}
