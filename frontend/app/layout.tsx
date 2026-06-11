import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ThemeProvider from "@/components/ThemeProvider";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CityVoice — Signalez, Suivez, Changez Lomé",
  description:
    "Plateforme civique de signalement urbain pour Lomé, Togo. Signalez les problèmes de voirie, eau, éclairage et suivez leur résolution.",
  applicationName: "CityVoice",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased bg-base text-white">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
