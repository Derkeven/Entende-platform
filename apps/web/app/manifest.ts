import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Entende — Ideias em movimento",
    short_name: "Entende",
    description: "Um espaço para pensar, debater e descobrir outras perspetivas.",
    start_url: "/posts",
    display: "standalone",
    background_color: "#F8F6F1",
    theme_color: "#E45B50",
    orientation: "portrait",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    categories: ["social", "education", "news"],
    screenshots: [],
  }
}
