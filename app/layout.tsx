import type { Metadata, Viewport } from "next";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { UpdatePrompt } from "@/components/pwa/update-prompt";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gather — Event RSVP",
  description: "Create events, collect RSVPs, manage guest lists, and check in attendees.",
  applicationName: "Gather",
  appleWebApp: { capable: true, title: "Gather", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the app draw under the notch/home bar; layouts pad with env(safe-area-inset-*).
  viewportFit: "cover",
  themeColor: "#FFFFFF",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <RegisterServiceWorker />
        <UpdatePrompt />
      </body>
    </html>
  );
}
