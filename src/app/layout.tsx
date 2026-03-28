import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DIEU — Knowledge Space Platform",
  description: "Tu n'achètes pas du contenu. Tu entres dans un système de transformation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
