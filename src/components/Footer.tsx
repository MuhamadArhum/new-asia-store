import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/dealership';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  whatsappNumber: string;
}

export function Footer({ whatsappNumber }: FooterProps) {
  const [showFloatingCta, setShowFloatingCta] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const vehiclesEl = document.getElementById('vehicles');
      if (vehiclesEl) {
        setShowFloatingCta(vehiclesEl.getBoundingClientRect().top <= window.innerHeight * 0.65);
      } else {
        setShowFloatingCta(window.scrollY > window.innerHeight * 1.5);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const quickWhatsAppUrl = buildWhatsAppUrl(
    whatsappNumber,
    'Assalam-o-Alaikum NEW ASIA VEHICLE, I would like assistance from your Pakistan showroom desk.',
  );

  return (
    <>
      <footer className="border-t border-slate-200 bg-white py-12 text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="flex flex-col items-start gap-2">
            <BrandLogo variant="stacked" darkSurface={false} />
            <p className="text-xs font-medium tracking-wider text-slate-500 uppercase">
              Unveiling a Spectrum of Innovation
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm font-medium text-slate-600">
            <a href="#vehicles" className="hover:text-[#0F172A] transition-colors">
              Vehicles
            </a>
            <a
              href="#installment-plan"
              className="hover:text-[#0F172A] transition-colors"
            >
              Installment Plan
            </a>
            <a href="#dealerships" className="hover:text-[#0F172A] transition-colors">
              Dealerships
            </a>
            <a
              href={quickWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#D32F2F] hover:text-[#B71C1C] transition-colors"
            >
              WhatsApp Desk (+{whatsappNumber})
            </a>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-slate-200 px-4 pt-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row">
            <span>© {new Date().getFullYear()} NEW ASIA VEHICLE Pakistan.</span>
            <span>
              Indicative prices in PKR are subject to dealership city freight
              and registration terms.
            </span>
          </div>
        </div>
      </footer>

      {/* Floating Bottom-Right WhatsApp Quick Button (appears after scrolling past hero) */}
      <a
        href={quickWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with NEW ASIA VEHICLE on WhatsApp"
        className={`fixed right-4 bottom-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[#D32F2F] px-4 text-sm font-semibold text-white shadow-lg ring-2 ring-white/80 transition-all duration-200 hover:scale-105 hover:bg-[#B71C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] sm:right-6 sm:bottom-6 ${
          showFloatingCta
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-4 opacity-0 pointer-events-none'
        }`}
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp Desk</span>
      </a>
    </>
  );
}
