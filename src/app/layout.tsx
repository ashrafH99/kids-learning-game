import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/client/i18n";
import { FxProvider } from "@/components/Fx";
import VisitTracker from "@/components/VisitTracker";

export const metadata: Metadata = {
  title: "EduQuest Malaysia — Learn, Play, Earn & Level Up!",
  description: "Family learning RPG for Malaysian primary school (KSSR Year 1–6).",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#7c3aed" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ms">
      <body>
        <LangProvider>
          <FxProvider>{children}</FxProvider>
          <VisitTracker />
        </LangProvider>
      </body>
    </html>
  );
}
