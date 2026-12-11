import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FitApp Marketing Portal",
    short_name: "FitApp",
    description: "Content, analytics, outreach and meetings for FitApp",
    start_url: "/",
    display: "standalone",
    background_color: "#f6fbf8",
    theme_color: "#16a34a",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
