import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Fala! — ideias em movimento",
    short_name: "Fala!",
    description: "Um espaço para pensar, debater e descobrir outras perspetivas.",
    start_url: "/posts",
    display: "standalone",
    background_color: "#F8F6F1",
    theme_color: "#E45B50",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    categories: ["social", "education", "news"],
    screenshots: [],
  }
}
