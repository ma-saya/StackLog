import type { Metadata } from 'next';
import { Noto_Sans_JP } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Layers, CheckSquare } from 'lucide-react';

import { NotificationManager } from '@/components/NotificationManager';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ThemeToggle } from '@/components/ThemeToggle';

const notoSansJP = Noto_Sans_JP({ subsets: ['latin'], weight: ['400', '500', '700'] });

export const metadata: Metadata = {
  title: 'StackLog - Smart Learning Tracker',
  description: 'Track your growth and visualize your progress.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className={cn(notoSansJP.className, 'min-h-screen bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary')}>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
        <NotificationManager />
        <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
           <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-8 max-w-6xl">
             <div className="flex items-center gap-8">
               <div className="flex items-center gap-2 group cursor-pointer">
                 <div className="bg-primary p-1.5 rounded-lg text-primary-foreground shadow-lg shadow-primary/30 transition-transform group-hover:scale-105">
                    <Layers className="h-5 w-5" />
                 </div>
                 <Link href="/" className="text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                   StackLog
                 </Link>
               </div>
               
               {/* Nav Links */}
               <div className="hidden md:flex items-center gap-1 text-sm font-medium text-muted-foreground">
                  <Link href="/" className="hover:text-primary hover:bg-secondary/50 px-3 py-2 rounded-md transition-all">ダッシュボード</Link>
                  <Link href="/calendar" className="hover:text-primary hover:bg-secondary/50 px-3 py-2 rounded-md transition-all">カレンダー</Link>
                  <Link href="/stats" className="hover:text-primary hover:bg-secondary/50 px-3 py-2 rounded-md transition-all">レポート</Link>
                  <Link href="/tasks" className="flex items-center gap-1 hover:text-primary hover:bg-secondary/50 px-3 py-2 rounded-md transition-all">
                    <CheckSquare className="h-4 w-4" /> タスク
                  </Link>
                  <Link href="/settings" className="hover:text-primary hover:bg-secondary/50 px-3 py-2 rounded-md transition-all">設定</Link>
               </div>
             </div>
             <div className="flex items-center gap-4">
                <ThemeToggle />
                {/* Profile placeholder */}
                <div className="h-9 w-9 rounded-full bg-secondary border border-border flex items-center justify-center text-muted-foreground shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                    <span className="text-xs font-bold">U</span>
                </div>
             </div>
           </div>
        </nav>
        <main className="container mx-auto p-4 sm:p-8 max-w-5xl">
          {children}
        </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
