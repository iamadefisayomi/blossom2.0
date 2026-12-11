export type Place = { name: string; city: string; province: Province; lat: number; lng: number }
export type Province = "NS" | "ON" | "BC"

/** Where Blossom leads. Shown first everywhere; the other cities stay available. */
export const HOME_CITY = { name: "Truro", province: "NS" as Province, label: "Truro, Nova Scotia", lat: 45.3657, lng: -63.2865 }

/** How far a caregiver can be from a family and still be matched or alerted. */
export const MATCH_RADIUS_KM = 60

/** Each province's clock. Times are entered and shown in the family's local time. */
export const PROVINCE_ZONE: Record<string, string> = { NS: "America/Halifax", ON: "America/Toronto", BC: "America/Vancouver" }

/** Communities used for location (no geocoding key needed). Truro's come first. */
export const NEIGHBOURHOODS: Place[] = [
  { name: "Downtown Truro", city: "Truro", province: "NS", lat: 45.3657, lng: -63.2865 },
  { name: "Truro West End", city: "Truro", province: "NS", lat: 45.364, lng: -63.306 },
  { name: "Bible Hill", city: "Truro", province: "NS", lat: 45.3763, lng: -63.2485 },
  { name: "Salmon River", city: "Truro", province: "NS", lat: 45.369, lng: -63.219 },
  { name: "Valley", city: "Truro", province: "NS", lat: 45.3886, lng: -63.1989 },
  { name: "Millbrook", city: "Truro", province: "NS", lat: 45.3317, lng: -63.2963 },
  { name: "Hilden", city: "Truro", province: "NS", lat: 45.3067, lng: -63.2932 },
  { name: "Lower Onslow", city: "Truro", province: "NS", lat: 45.3759, lng: -63.3678 },
  { name: "Brookfield", city: "Truro", province: "NS", lat: 45.2657, lng: -63.2136 },
  { name: "Debert", city: "Truro", province: "NS", lat: 45.4377, lng: -63.4586 },
  { name: "Stewiacke", city: "Truro", province: "NS", lat: 45.1371, lng: -63.3484 },
  { name: "Tatamagouche", city: "Truro", province: "NS", lat: 45.7109, lng: -63.2879 },
  { name: "Halifax Peninsula", city: "Halifax", province: "NS", lat: 44.6486, lng: -63.5859 },
  { name: "Dartmouth", city: "Halifax", province: "NS", lat: 44.68, lng: -63.572 },
  { name: "Bedford", city: "Halifax", province: "NS", lat: 44.7304, lng: -63.6582 },
  { name: "New Glasgow", city: "New Glasgow", province: "NS", lat: 45.5869, lng: -62.6484 },
  { name: "Antigonish", city: "Antigonish", province: "NS", lat: 45.6214, lng: -61.9905 },
  { name: "The Beaches", city: "Toronto", province: "ON", lat: 43.6716, lng: -79.2966 },
  { name: "Leslieville", city: "Toronto", province: "ON", lat: 43.6629, lng: -79.3335 },
  { name: "Danforth / Greektown", city: "Toronto", province: "ON", lat: 43.6784, lng: -79.3489 },
  { name: "Riverdale", city: "Toronto", province: "ON", lat: 43.6697, lng: -79.3527 },
  { name: "Annex", city: "Toronto", province: "ON", lat: 43.6703, lng: -79.4072 },
  { name: "Liberty Village", city: "Toronto", province: "ON", lat: 43.6376, lng: -79.4205 },
  { name: "King West", city: "Toronto", province: "ON", lat: 43.6441, lng: -79.4012 },
  { name: "High Park", city: "Toronto", province: "ON", lat: 43.6535, lng: -79.4646 },
  { name: "Roncesvalles", city: "Toronto", province: "ON", lat: 43.6487, lng: -79.4486 },
  { name: "Leaside", city: "Toronto", province: "ON", lat: 43.7047, lng: -79.3664 },
  { name: "North York Centre", city: "Toronto", province: "ON", lat: 43.7686, lng: -79.4126 },
  { name: "Etobicoke", city: "Toronto", province: "ON", lat: 43.6205, lng: -79.5132 },
  { name: "Scarborough", city: "Toronto", province: "ON", lat: 43.7731, lng: -79.2578 },
  { name: "Markham", city: "Markham", province: "ON", lat: 43.8561, lng: -79.337 },
  { name: "Mississauga", city: "Mississauga", province: "ON", lat: 43.589, lng: -79.6441 },
  { name: "The Glebe", city: "Ottawa", province: "ON", lat: 45.4004, lng: -75.6879 },
  { name: "ByWard Market", city: "Ottawa", province: "ON", lat: 45.4285, lng: -75.6915 },
  { name: "Kitsilano", city: "Vancouver", province: "BC", lat: 49.2684, lng: -123.1683 },
  { name: "Mount Pleasant", city: "Vancouver", province: "BC", lat: 49.2625, lng: -123.1003 },
]

/** The same list grouped by city, in display order. */
export const CITIES = [...new Set(NEIGHBOURHOODS.map((n) => n.city))].map((city) => {
  const places = NEIGHBOURHOODS.filter((n) => n.city === city)
  return { city, province: places[0].province, places }
})

export const LANGUAGES = ["English", "French", "Mandarin", "Cantonese", "Punjabi", "Tagalog", "Spanish", "Arabic", "Tamil", "Portuguese"]

export const PHILOSOPHIES = ["Montessori", "Play-based", "Forest school / nature", "Reggio Emilia", "Waldorf"]

export const CREDENTIAL_TYPES = [
  { value: "vsc", label: "Police Vulnerable Sector Check" },
  { value: "first_aid", label: "Standard First Aid" },
  { value: "cpr", label: "CPR-C / Infant CPR" },
  { value: "rece", label: "Early childhood educator (ECE / RECE)" },
  { value: "gov_id", label: "Government photo ID" },
  { value: "other", label: "Other certificate" },
] as const

export const CREDENTIAL_LABEL: Record<string, string> = Object.fromEntries(CREDENTIAL_TYPES.map((c) => [c.value, c.label]))

/** CRA child care expense limits (Income Tax Act s.63): per child, per year. */
export const CRA_LIMIT_UNDER_7 = 800_000
export const CRA_LIMIT_7_TO_16 = 500_000
