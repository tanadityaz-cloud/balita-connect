import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Balita Center — Sistem Operasi Montessori & Childcare',
  description:
    'Sistem operasi lengkap untuk jaringan sekolah Montessori dan childcare di Indonesia, dengan laporan harian sebagai produk inti, kurikulum Montessori terstruktur, keuangan SPP, dan portal orang tua Balita Connect.',
  openGraph: {
    title: 'Balita Center — Sistem Operasi Montessori & Childcare',
    description:
      'Sistem operasi lengkap untuk jaringan sekolah Montessori dan childcare di Indonesia.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Balita Center — Sistem Operasi Montessori & Childcare',
    description:
      'Sistem operasi lengkap untuk jaringan sekolah Montessori dan childcare di Indonesia.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <body
        suppressHydrationWarning
        className="font-sans bg-[#FFF9F0] text-[#16233F] antialiased selection:bg-[#BCE9D7] selection:text-[#16233F]"
      >
        {children}
      </body>
    </html>
  );
}
