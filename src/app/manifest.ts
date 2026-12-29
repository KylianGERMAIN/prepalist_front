import type { MetadataRoute } from "next";

// Couleurs en dur : un manifeste ne lit pas les variables CSS de globals.css.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PrepaList",
    short_name: "PrepaList",
    description: "Planifie tes repas et ta liste de courses.",
    lang: "fr",
    id: "/",
    // Et non "/", qui montrerait la page d'accueil une fois la session expirée ; connecté, le proxy y ramène.
    start_url: "/login",
    display: "standalone",
    background_color: "#fcfcfd",
    theme_color: "#fcfcfd",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
