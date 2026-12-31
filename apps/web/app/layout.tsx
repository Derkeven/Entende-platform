import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import { Providers } from "@/components/providers"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], display: "swap" })

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F6F1" },
    { media: "(prefers-color-scheme: dark)", color: "#12151C" },
  ],
  width: "device-width",
  initialScale: 1,
}

export const metadata: Metadata = {
  metadataBase: new URL("https://fala-me-facam.vercel.app"),
  applicationName: "Fala!",
  title: {
    default: "Fala! — ideias em movimento",
    template: "%s | Fala!",
  },
  description: "Fala! é uma comunidade para partilhar ideias, conversar, debater e descobrir novas perspetivas.",
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "Fala!",
    title: "Fala! — ideias em movimento",
    description: "A comunidade de Me Faça Entender para partilhar ideias e descobrir outras perspetivas.",
    locale: "pt_PT",
    url: "https://fala-me-facam.vercel.app/",
  },
  twitter: {
    card: "summary",
    title: "Fala! — ideias em movimento",
    description: "A comunidade de Me Faça Entender para partilhar ideias e descobrir outras perspetivas.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
