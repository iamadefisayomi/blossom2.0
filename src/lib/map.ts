/**
 * Map pictures ("tiles") come from OpenStreetMap by default. Its free server is
 * meant for light use: for a busy site set NEXT_PUBLIC_MAP_TILE_URL to a paid
 * provider (MapTiler, Stadia…) and NEXT_PUBLIC_MAP_ATTRIBUTION to its credit line.
 */
export const MAP_TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
export const MAP_ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

export type MapPoint = {
  id: string
  lat: number
  lng: number
  label: string
  /** Second line in the popup. */
  detail?: string
  href?: string
  /** Text inside the pin, such as "$28". */
  badge?: string
  tone?: "home" | "care" | "muted"
  /** Shades the area around the point, since we only know neighbourhoods. */
  radiusKm?: number
}

/** People in the same neighbourhood share one coordinate: fan them out so every pin can be seen and clicked. */
export function spread(points: MapPoint[]): MapPoint[] {
  const groups = new Map<string, MapPoint[]>()
  for (const p of points) groups.set(`${p.lat},${p.lng}`, [...(groups.get(`${p.lat},${p.lng}`) ?? []), p])
  return [...groups.values()].flatMap((g) =>
    g.length === 1
      ? g
      : g.map((p, i) => {
          const angle = (2 * Math.PI * i) / g.length - Math.PI / 2
          const r = 0.0045 + g.length * 0.0004
          return { ...p, lat: p.lat + r * Math.sin(angle), lng: p.lng + (r * Math.cos(angle)) / Math.cos((p.lat * Math.PI) / 180) }
        }),
  )
}
