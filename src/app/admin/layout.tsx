import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/church/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import '../globals.css';
import './admin.css';

export const metadata: Metadata = { title: 'ASD · Admin', robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
