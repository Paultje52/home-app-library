import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Home Server App Library',
  description: 'Manage your home server applications',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
