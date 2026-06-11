import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { SiteHeader } from "@/components/layout/SiteHeader"
import { VideoBackground } from "@/components/layout/VideoBackground"
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "Balanța lemnului — fluxul lemnului din România, 2024",
  description:
    "Ce se întâmplă cu lemnul din pădurile României? O privire transparentă asupra fluxului forestier 2024, din date SUMAL 2.0.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="ro"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", geist.variable)}
    >
      <body className="min-h-svh">
        {/* Fundal video (faded) + bară de sus — identice pe tot site-ul.
            forcedTheme="dark": experiență imersivă peste fundalul de pădure. */}
        <ThemeProvider forcedTheme="dark">
          <VideoBackground />
          <SiteHeader />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
