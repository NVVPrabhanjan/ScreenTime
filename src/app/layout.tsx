import type { Metadata } from 'next';
import Header from '@/components/Header';
import OnboardingModal from '@/components/OnboardingModal';
import './globals.css';

export const metadata: Metadata = {
  title: 'ScreenTime — Anonymous Screen Time Tracker',
  description:
    'Upload your screen time screenshots anonymously. Track monthly averages and compare with the community.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Header />
        <OnboardingModal />
        {children}
      </body>
    </html>
  );
}
