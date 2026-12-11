import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "UniTrack — Your academic journey, simplified", description: "A clearer way to understand and plan your academic journey." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
