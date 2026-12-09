import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { RulesDocument } from "@/components/rules/RulesDocument";
import { RulesButton, RulesProvider } from "@/components/rules/RulesOverlay";
import { fr } from "@/lib/i18n/fr";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: fr.common.appName,
  description: fr.common.tagline,
  applicationName: fr.common.appName,
  appleWebApp: {
    capable: true,
    title: fr.common.appName,
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#08070f",
  viewportFit: "cover",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#contenu"
          className="sr-only rounded-lg bg-rift-700 px-4 py-2 font-semibold text-white focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
        >
          {fr.common.skipToContent}
        </a>
        <RulesProvider document={<RulesDocument />}>
          <MotionProvider>
            <div className="flex flex-1 flex-col">{children}</div>
          </MotionProvider>
          <footer className="flex flex-col items-center gap-2 px-4 py-6 text-center text-xs text-ink-400">
            <RulesButton variant="footer" />
            <p data-testid="legal-notice">{fr.common.legal}</p>
          </footer>
        </RulesProvider>
      </body>
    </html>
  );
}
