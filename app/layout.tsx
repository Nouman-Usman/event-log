import type { Metadata } from "next";
import { Bricolage_Grotesque, Newsreader } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const serif = Newsreader({ subsets: ["latin"], variable: "--font-body-serif" });

export const metadata: Metadata = {
  title: "Replycard: an invitation page that collects your RSVPs",
  description:
    "Give every event its own invitation page with a countdown, schedule and venue. Guests reply from a link. You watch the answers arrive.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${display.className} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
