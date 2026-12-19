import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daywise — A little less busy. A lot more focused.",
  description:
    "Your personal space for tasks, priorities, and a calmer workday. Early browser-local prototype.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
