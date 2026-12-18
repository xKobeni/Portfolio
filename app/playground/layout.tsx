import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tools',
  description: 'Free browser tools for images, colors, files, text, QR codes, and more.',
  openGraph: {
    title: 'Adrian Perce • Tools',
    description: 'Free browser tools for images, colors, files, text, QR codes, and more.',
    images: [{ url: '/og/playground.svg', width: 1200, height: 630, alt: 'Adrian Perce • Tools' }],
  },
};

export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
