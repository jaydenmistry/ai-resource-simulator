import type { MetadataRoute } from "next";

/** Lets phones add the site to the home screen with its own icon and colors. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Receipt: what AI costs",
    short_name: "The Receipt",
    description:
      "Ask a real AI a question and see the electricity, water, and minerals behind the answer. Then decide how a Georgia town spends its compute.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f3ec",
    theme_color: "#f6f3ec",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
