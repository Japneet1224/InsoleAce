import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useSmoothScroll } from '../motion';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { Header } from './Header';

export interface PageLayoutProps {
  title?: string;
  description?: string;
  children: ReactNode;
}

export function PageLayout({ title, description, children }: PageLayoutProps) {
  const { pathname } = useLocation();
  const { scrollTo, refreshScrollTriggers } = useSmoothScroll();

  useEffect(() => {
    if (title) {
      document.title = title;
    }
    if (description) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
  }, [description, title]);

  useEffect(() => {
    scrollTo(0, { immediate: true });
    const id = window.setTimeout(() => {
      refreshScrollTriggers();
    }, 60);
    return () => window.clearTimeout(id);
  }, [pathname, refreshScrollTriggers, scrollTo]);

  return (
    <div className="min-h-screen bg-obsidian text-bone">
      <Header />
      <main className="min-h-screen">{children}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
