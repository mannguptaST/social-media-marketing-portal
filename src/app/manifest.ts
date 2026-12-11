import type { MetadataRoute } from "next";
import { APP_NAME } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${APP_NAME} Marketing Portal`,
    short_name: APP_NAME,
    description: `Content, analytics, outreach and meetings for ${APP_NAME}`,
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
