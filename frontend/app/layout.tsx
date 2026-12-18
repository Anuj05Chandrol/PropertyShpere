import "./style.css";
import type { ReactNode } from "react";
export const metadata = {
  title: "PropertySphere · Rental management",
  description: "Find a home and manage your rental.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
