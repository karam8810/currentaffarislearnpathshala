
import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import LayoutWrapper from '@/components/layout-wrapper';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'LearnPathShala | Current Affairs for Competitive Exams',
  description:
    'Clear, exam-ready current affairs for aspirants who want to stay informed and ahead.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <LayoutWrapper>{children}</LayoutWrapper>
      </body>
    </html>
  );
}
