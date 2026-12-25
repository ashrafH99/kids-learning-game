import type { MetadataRoute } from "next";

/** Served at /manifest.webmanifest and linked from every page by Next.js. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "EduQuest Malaysia",
    short_name: "EduQuest",
    description: "Family learning RPG for Malaysian primary school (KSSR Year 1–6).",
    lang: "en",
    dir: "ltr",
    // The home page sends linked devices to "Who's playing?" and logged-in users to their own area.
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    theme_color: "#7c3aed",
    background_color: "#ede9fe",
    categories: ["education", "games", "kids"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
