import type { MetadataRoute } from "next";
import { fr } from "@/lib/i18n/fr";

/** Web app manifest: makes the site installable on a phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: fr.common.appName,
    short_name: fr.common.appName,
    description: fr.common.tagline,
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#08070f",
    theme_color: "#08070f",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
