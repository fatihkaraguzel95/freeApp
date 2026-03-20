import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "FreeApp - AI Mini App Factory",
  description: "Submit ideas, get apps built by AI automatically",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-[#0f0f13] text-white antialiased">
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
