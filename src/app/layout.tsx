import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/client/i18n";
import { FxProvider } from "@/components/Fx";
import VisitTracker from "@/components/VisitTracker";

export const metadata: Metadata = {
  title: "EduQuest Malaysia — Learn, Play, Earn & Level Up!",
  description: "Family learning RPG for Malaysian primary school (KSSR Year 1–6).",
  robots: { index: false, follow: false },
  applicationName: "EduQuest Malaysia",
  // Add to Home Screen (the manifest itself is src/app/manifest.ts; icons are built by scripts/make-icons.mjs).
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/icons/apple-touch-icon-167.png", sizes: "167x167", type: "image/png" },
      { url: "/icons/apple-touch-icon-152.png", sizes: "152x152", type: "image/png" },
    ],
  },
  // "default" keeps the clock and battery readable on the game's light background.
  appleWebApp: { capable: true, title: "EduQuest", statusBarStyle: "default" },
  // Next.js only writes the newer "mobile-web-app-capable"; older iOS versions need Apple's own tag.
  other: { "apple-mobile-web-app-capable": "yes" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#7c3aed" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LangProvider>
          <FxProvider>{children}</FxProvider>
          <VisitTracker />
        </LangProvider>
      </body>
    </html>
  );
}
