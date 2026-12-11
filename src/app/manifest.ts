import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Blossom Child Care",
    short_name: "Blossom",
    description: "Verified childcare in Truro, Nova Scotia and across Canada.",
    start_url: "/home",
    display: "standalone",
    background_color: "#fbf9f5",
    theme_color: "#183b32",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  }
}
