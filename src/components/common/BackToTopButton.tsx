import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLocation } from 'react-router-dom';

interface BackToTopButtonProps {
  threshold?: number;
}

/** Floating button that appears after scrolling down long pages to return smoothly to the top. */
export function BackToTopButton({ threshold = 360 }: BackToTopButtonProps) {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      const scrollableDistance = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(scrollableDistance >= threshold && window.scrollY > threshold);
    };

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', updateVisibility, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', updateVisibility);
    };
  }, [threshold, pathname]);

  const handleScrollToTop = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-6 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200/90 bg-white/95 text-neutral-800 backdrop-blur-md airbnb-shadow transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF385C] hover:bg-[#FF385C] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF385C] focus-visible:ring-offset-2 sm:bottom-8 sm:right-8 sm:h-12 sm:w-12 print:hidden ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
