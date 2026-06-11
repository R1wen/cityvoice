import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CityVoice — Signalement Urbain Lomé",
    short_name: "CityVoice",
    description: "Plateforme civique de signalement urbain pour Lomé, Togo",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    categories: ["utilities", "government"],
    lang: "fr",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Faire un signalement",
        short_name: "Signaler",
        description: "Créer un nouveau signalement urbain",
        url: "/signalement",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Carte des signalements",
        short_name: "Carte",
        description: "Voir la carte interactive",
        url: "/carte",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
    ],
  };
}
