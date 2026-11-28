import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dakar Bourguiba Automobile",
  description: "Pièces détachées, garage, entretien et dépannage automobile à Dakar.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
