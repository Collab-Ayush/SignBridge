
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SignBridge | AI Sign Language Recognition",
  description:
    "SignBridge is an AI-powered sign language recognition and accessibility platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
  lang="en"
  data-theme="dark"
  data-scroll-behavior="smooth"
  suppressHydrationWarning
>
      <body>{children}</body>
    </html>
  );
}
