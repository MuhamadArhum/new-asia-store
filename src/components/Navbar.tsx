import { useState } from 'react';
import { Menu, MessageCircle, Settings, Shield, User, X } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { VehicleCategory, buildWhatsAppUrl } from '../utils/dealership';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  whatsappNumber: string;
  onOpenSettings: () => void;
  onOpenAccount: (tab?: 'signin' | 'signup') => void;
  onOpenAdmin: () => void;
  onSelectCategoryFromNav: (category: VehicleCategory) => void;
}

export function Navbar({
  whatsappNumber,
  onOpenSettings,
  onOpenAccount,
  onOpenAdmin,
  onSelectCategoryFromNav,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAdmin } = useFirebase();

  const bookWhatsAppUrl = buildWhatsAppUrl(
    whatsappNumber,
    'Assalam-o-Alaikum NEW ASIA VEHICLE, I would like to book a vehicle or inquire about dealership pricing in Pakistan.',
  );

  const handleNavFilter = (
    e: React.MouseEvent<HTMLAnchorElement>,
    category: VehicleCategory,
  ) => {
    e.preventDefault();
    onSelectCategoryFromNav(category);
    setMobileMenuOpen(false);
    const el = document.getElementById('vehicles');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#070B14]/95 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:gap-6 lg:px-8">
        {/* Zone 1: Official New Asia Logo & Wordmark */}
        <a
          href="#top"
          className="inline-flex items-center whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          aria-label="NEW ASIA VEHICLE Home"
        >
          <BrandLogo variant="navbar" darkSurface />
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 text-sm font-semibold text-slate-300"
        >
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'all')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            Vehicles
          </a>
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'commercial')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            3-Wheelers
          </a>
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'scooter')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            E-Scooters
          </a>
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'adventure')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            Adventure Bikes
          </a>
          <a
            href="#installment-plan"
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            Installment Plan
          </a>
          <a
            href="#dealerships"
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            Dealerships
          </a>
        </nav>

        {/* Zone 3: Primary Action, Account/Admin & Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="Open Dealership Admin Console"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenAccount('signin')}
            aria-label={user ? 'Open customer account portal' : 'Sign in or sign up'}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-[11px] sm:gap-1.5 sm:px-3 sm:text-xs font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            <User className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>{user ? 'Account' : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configure dealership WhatsApp number"
            title="Configure WhatsApp Number"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>

          <a
            href={bookWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#D32F2F] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#B71C1C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Book on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-800 bg-[#090F1D] px-4 py-4 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            <a
              href="#vehicles"
              onClick={(e) => handleNavFilter(e, 'all')}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Vehicles
            </a>
            <a
              href="#vehicles"
              onClick={(e) => handleNavFilter(e, 'commercial')}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              3-Wheelers
            </a>
            <a
              href="#vehicles"
              onClick={(e) => handleNavFilter(e, 'scooter')}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              E-Scooters
            </a>
            <a
              href="#vehicles"
              onClick={(e) => handleNavFilter(e, 'adventure')}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Adventure Bikes
            </a>
            <a
              href="#installment-plan"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Installment Plan
            </a>
            <a
              href="#dealerships"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Dealerships
            </a>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdmin();
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/15 px-3 py-2.5 text-left text-sm font-semibold text-amber-300"
              >
                <Shield className="h-4 w-4 text-[#F59E0B]" />
                <span>Admin Console</span>
              </button>
            )}
            <a
              href={bookWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D32F2F] px-4 py-3 text-sm font-semibold text-white hover:bg-[#B71C1C]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Book on WhatsApp</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
