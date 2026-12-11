"use client"
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { MapPin } from "lucide-react"
import "leaflet/dist/leaflet.css"
import { MAP_ATTRIBUTION, MAP_TILE_URL, spread, type MapPoint } from "@/lib/map"
import { HOME_CITY } from "@/lib/constants"
import { cn } from "@/lib/utils"

const PIN = {
  home: "bg-coral text-coral-foreground",
  care: "bg-primary text-white",
  muted: "bg-white text-primary",
} as const
const COLOR = { home: "#fe875d", care: "#0f9b8e", muted: "#5b6360" } as const

/**
 * An interactive map. The map library loads only once the map scrolls into
 * view, so pages stay light. Points are neighbourhoods, never street addresses.
 * Everything on it should also be available as text nearby.
 */
export function AreaMap({ points, label, className, zoom = 13 }: { points: MapPoint[]; label: string; className?: string; zoom?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting")
  const key = JSON.stringify(points)

  useEffect(() => {
    const el = box.current
    if (!el) return
    let stop = false
    let cleanup = () => {}
    const open = async () => {
      const L = await import("leaflet")
      if (stop) return
      const map = L.map(el, { scrollWheelZoom: false, attributionControl: true })
      map.attributionControl.setPrefix(false)
      L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 18 }).addTo(map)
      const bounds = L.latLngBounds([])
      for (const p of spread(JSON.parse(key) as MapPoint[])) {
        const tone = p.tone ?? "care"
        if (p.radiusKm) {
          const c = L.circle([p.lat, p.lng], { radius: p.radiusKm * 1000, color: COLOR[tone], weight: 1.5, fillOpacity: 0.12, interactive: false }).addTo(map)
          bounds.extend(c.getBounds())
        }
        bounds.extend([p.lat, p.lng])
        // Built from DOM nodes, not HTML strings, so names can't inject markup.
        const pin = document.createElement("span")
        pin.className = cn("absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 font-sans text-xs font-bold whitespace-nowrap shadow-lg ring-2 ring-white transition-transform hover:scale-110", PIN[tone])
        pin.textContent = p.badge ?? (tone === "home" ? "You" : "•")
        const marker = L.marker([p.lat, p.lng], { icon: L.divIcon({ html: pin, className: "", iconSize: [0, 0] }), title: p.label, alt: p.label, keyboard: true, zIndexOffset: tone === "home" ? -100 : 0 }).addTo(map)
        const pop = document.createElement("div")
        pop.className = "font-sans"
        const name = document.createElement(p.href ? "a" : "p")
        name.className = "block text-sm font-semibold !text-primary"
        name.textContent = p.label
        if (p.href) {
          const href = p.href
          ;(name as HTMLAnchorElement).href = href
          name.addEventListener("click", (event) => {
            const e = event as MouseEvent
            if (e.metaKey || e.ctrlKey) return
            e.preventDefault()
            router.push(href)
          })
        }
        pop.append(name)
        if (p.detail) {
          const d = document.createElement("p")
          d.className = "!mt-0.5 !mb-0 text-xs text-muted-foreground"
          d.textContent = p.detail
          pop.append(d)
        }
        marker.bindPopup(pop, { closeButton: false, offset: [0, -8] })
      }
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [36, 36], maxZoom: zoom })
      else map.setView([HOME_CITY.lat, HOME_CITY.lng], 11)
      setState("ready")
      const resize = new ResizeObserver(() => map.invalidateSize())
      resize.observe(el)
      cleanup = () => {
        resize.disconnect()
        map.remove()
      }
    }
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        seen.disconnect()
        open().catch(() => setState("failed"))
      },
      { rootMargin: "200px" },
    )
    seen.observe(el)
    return () => {
      stop = true
      seen.disconnect()
      cleanup()
    }
  }, [key, router, zoom])

  return (
    // `isolate` keeps the map's own layers below the sticky header and menus.
    <div className={cn("relative isolate overflow-hidden rounded-2xl bg-sky-soft ring-1 ring-black/5", className)}>
      <div ref={box} role="region" aria-label={label} className="absolute inset-0 z-0 !bg-sky-soft" />
      {state !== "ready" && (
        <p className="pointer-events-none absolute inset-0 z-10 grid place-items-center text-sm font-medium text-primary/70">
          <span className="flex items-center gap-2"><MapPin className="size-4" /> {state === "failed" ? "The map couldn't load." : "Loading map…"}</span>
        </p>
      )}
    </div>
  )
}
