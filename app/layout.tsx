import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { SessionProvider } from "@/components/session";
import { brand } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: `${brand.name}: AI image and video studio`, template: `%s | ${brand.name}` },
  description: brand.description,
};

export const viewport: Viewport = {
  themeColor: "#e3e6ea",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh flex flex-col">
        <SessionProvider>
          <Nav />
          <main className="flex-1">{children}</main>
          <Footer />
        </SessionProvider>
      </body>
    </html>
  );
}
