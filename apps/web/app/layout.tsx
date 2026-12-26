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
  applicationName: "Verdes",
  title: {
    default: "Verdes — ideias em movimento",
    template: "%s | Verdes",
  },
  description: "Verdes, a comunidade de Me Façam Entender para partilhar ideias, conversar, debater e descobrir outras perspetivas.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "Verdes",
    title: "Verdes — ideias em movimento",
    description: "A comunidade de Me Façam Entender para partilhar ideias e descobrir outras perspetivas.",
    locale: "pt_PT",
  },
  twitter: {
    card: "summary",
    title: "Verdes — ideias em movimento",
    description: "A comunidade de Me Façam Entender para partilhar ideias e descobrir outras perspetivas.",
  },
  robots: {
    index: true,
    follow: true,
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
