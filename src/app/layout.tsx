import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import IosInstallBanner from "@/components/IosInstallBanner";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: ["500", "600", "700"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://dembasolution.com"),
  title: "D-lices — Gestion Boulangerie & Pâtisserie (Cloud Entreprise, QR & Bluetooth)",
  description:
    "Application autonome, légère et installable (PWA) pour boulangeries et pâtisseries : caisse Mobile Money & Cash, stock, intrants, cérémonies, distributeurs, retours en vrac par sac, comptabilité, synchronisation Cloud Entreprise et transfert local QR Code & Bluetooth.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "D-lices",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-512.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#221611",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable} h-full`}
    >
      <body className="min-h-full bg-[#FAF6F0] text-[#241813] antialiased selection:bg-[#C07324]/20 selection:text-[#241813]">
        <IosInstallBanner />
        {children}
      </body>
    </html>
  );
}
