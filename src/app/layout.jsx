import "../styles.css";
import { headScript, trackingMode } from "@/lib/tracking";

const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const TITLE = "Peak Lab Peptides | Research-Grade Peptides, Third-Party Tested";
const DESCRIPTION =
  "Research-grade peptides at 99%+ purity, third-party tested by US labs with HPLC and mass spectrometry. Same-day shipping on orders before 6pm ET. For research use only.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "Peak Lab Peptides",
    title: TITLE,
    description:
      "Research-grade peptides at 99%+ purity, third-party tested by US labs. Same-day shipping on orders before 6pm ET. For research use only.",
    url: "/",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Peak Lab Peptides logo", type: "image/jpeg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: "Research-grade peptides at 99%+ purity, third-party tested by US labs. For research use only.",
    images: ["/og-image.jpg"],
  },
};

export const viewport = { themeColor: "#0a1024", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  // The client's tags, as WordPress prints them (src/lib/tracking.js). TRACKING=off|dry|on.
  const tracking = trackingMode();
  return (
    <html lang="en">
      <head>
        {tracking !== "off" && <script dangerouslySetInnerHTML={{ __html: headScript(tracking) }} />}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
