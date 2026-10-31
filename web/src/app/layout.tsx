import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '../components/Navbar';
import FloatingAiWidget from '../components/FloatingAiWidget';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AegisHealth | Blockchain Healthcare Record & AI Assistant Platform',
  description: 'Commercial prototype connecting Patients, Doctors, Diagnostic Labs, Pharmacies, and Super Admin with Hyperledger Fabric.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Navbar />
        <main className="min-h-[calc(100vh-4rem)]">{children}</main>
        <FloatingAiWidget />
      </body>
    </html>
  );
}
