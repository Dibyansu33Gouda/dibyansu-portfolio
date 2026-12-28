import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Dibyansu Gouda — Applied AI & Full-Stack Engineer',
  description:
    'Portfolio of Dibyansu Gouda: CareerCompass AI (Next.js + FastAPI + Groq Llama 3.3), Pandas data pipelines, Striver A2Z DSA tracker, and interactive 3D engineering.',
  icons: {
    icon: '/assets/favicon.svg',
  },
  openGraph: {
    title: 'Dibyansu Gouda — Applied AI & Full-Stack Engineer',
    description:
      'Production-backed portfolio with Hybrid pgvector RAG Copilot, CareerCompass AI Sandbox, and live GitHub DSA telemetry.',
    images: ['/assets/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
