import { DM_Sans } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700']
});

export const metadata = {
  title: 'Chanakya HR AI Chat App',
  description: 'Private and secure HR assistant platform.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${dmSans.className} bg-white text-ink antialiased`}>{children}</body>
    </html>
  );
}
