// app/layout.tsx
import { Providers } from './providers';
import UserSync from '@/components/layout/UserSync';
import Header from '@/components/layout/Header';
import './globals.css';
import { Space_Grotesk } from 'next/font/google'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-space-grotesk',
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={spaceGrotesk.variable}>
      <body>
        <Providers>
          <UserSync />
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}
