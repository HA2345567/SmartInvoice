import './globals.css';
import './styles/linear-theme.css';
import './styles/application-theme.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/700.css';
import '@fontsource/archivo/800.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/contexts/AuthContext';
import {ProductTracking} from '@/components/ProductTracking';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://smartinvoice.app'),
  title: {
    default: 'SmartInvoice - Professional Invoice Management',
    template: '%s | SmartInvoice',
  },
  description: 'Create, customize and download professional invoice PDFs. Keep saved invoices and client details together in SmartInvoice.',
  openGraph: {
    title: 'SmartInvoice - Professional Invoice Management',
    description: 'Create clear invoices, choose a design, and bring your saved documents and clients into one workspace.',
    type: 'website',
    siteName: 'SmartInvoice',
    images: [{ url: '/landing/smartinvoice-og.png?v=pixel-s', width: 1200, height: 630, alt: 'SmartInvoice Platform' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SmartInvoice - Professional Invoice Management',
    description: 'Create, customize and download your next invoice with SmartInvoice.',
    images: ['/landing/smartinvoice-og.png?v=pixel-s'],
  },
  icons: {
    icon: [{ url: '/favicon.png?v=pixel-s', type: 'image/png' }],
    shortcut: '/favicon.png?v=pixel-s',
    apple: '/apple-touch-icon.png?v=pixel-s',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#08090a" />
      </head>
      <body className="bg-background text-foreground font-sans antialiased">
        <AuthProvider>
          <ProductTracking/>
          <div className="relative z-10">
            {children}
            <Toaster />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
