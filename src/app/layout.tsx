import type { Metadata, Viewport } from "next";
import { Bungee, Chewy, DM_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import { GameProvider } from "@/context/GameContext";
import { MusicProvider } from "@/context/MusicContext";
import MusicToggle from "@/components/MusicToggle";

const bungee = Bungee({
  variable: "--font-bungee",
  weight: "400",
  subsets: ["latin"],
});

const chewy = Chewy({
  variable: "--font-chewy",
  weight: "400",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://brainybunch.ca'),
  title: "Brainy Bunch - Family Trivia Game",
  description: "Who's the smartest in the bunch? A fun multiplayer trivia game for family gatherings!",
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'Brainy Bunch - Family Trivia Game',
    description: "Who's the smartest in the bunch? A fun multiplayer trivia game for family gatherings!",
    url: 'https://brainybunch.ca',
    siteName: 'Brainy Bunch',
    images: [
      {
        url: '/android-chrome-512x512.png',
        width: 512,
        height: 512,
        alt: 'Brainy Bunch Logo',
      },
    ],
    locale: 'en_CA',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Brainy Bunch - Family Trivia Game',
    description: "Who's the smartest in the bunch? A fun multiplayer trivia game for family gatherings!",
    images: ['/android-chrome-512x512.png'],
  },
};

export const viewport: Viewport = {
  themeColor: "#241037",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${bungee.variable} ${chewy.variable} ${dmSans.variable} antialiased`}
      >
        <MusicProvider>
          <GameProvider>
            {children}
          </GameProvider>
          <MusicToggle />
        </MusicProvider>
        <Analytics />
      </body>
    </html>
  );
}
