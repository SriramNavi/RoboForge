import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { Toaster } from "@/lib/toast";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { BackgroundDetails } from "@/components/background-details";
import { PCBCurrentBackground } from "@/components/background/PCBCurrentBackground";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "RoboForge | Build Real Robots From Scratch",
  description: "Project-based robotics courses with real builds, simulation, controls, electronics, and AI robotics.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${spaceGrotesk.variable} font-sans antialiased`}>
        <AuthProvider>
          <div className="relative isolate min-h-screen grid-surface">
            <BackgroundDetails />
            <PCBCurrentBackground intensity="medium" />
            <Navbar />
            <main className="relative z-10">{children}</main>
            <Footer />
          </div>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
