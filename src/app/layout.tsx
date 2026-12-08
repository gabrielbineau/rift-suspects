import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionProvider";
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
        <MotionProvider>
          <div className="flex flex-1 flex-col">{children}</div>
        </MotionProvider>
        <footer className="text-ink-500 px-4 py-6 text-center text-xs">
          {fr.common.legal}
        </footer>
      </body>
    </html>
  );
}
