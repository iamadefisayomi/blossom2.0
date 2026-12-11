import type { Metadata, Viewport } from "next"
import { Poppins } from "next/font/google"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
})

// Zooming stays enabled: some people need it to read.
export const viewport: Viewport = { themeColor: "#183b32", viewportFit: "cover" }

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Blossom Child Care", template: "%s · Blossom" },
  description: "Verified childcare in Truro, Nova Scotia and across Canada: vetted caregivers, Care Circles, emergency backup care and CRA-ready receipts.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-CA" data-scroll-behavior="smooth" className={`${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <div aria-hidden className="bg-blossom pointer-events-none fixed inset-0 -z-10" />
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}
