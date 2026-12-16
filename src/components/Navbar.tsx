import { Menu, MessageCircle, Settings, Shield, User } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { VehicleCategory, buildWhatsAppUrl } from '../utils/dealership';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  whatsappNumber: string;
  isSidebarOpen: boolean;
  onOpenSidebar: () => void;
  onOpenSettings: () => void;
  onOpenAccount: (tab?: 'signin' | 'signup') => void;
  onOpenAdmin: () => void;
  onSelectCategoryFromNav: (category: VehicleCategory) => void;
}

export function Navbar({
  whatsappNumber,
  isSidebarOpen,
  onOpenSidebar,
  onOpenSettings,
  onOpenAccount,
  onOpenAdmin,
  onSelectCategoryFromNav,
}: NavbarProps) {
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
    const el = document.getElementById('vehicles');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-[0_4px_20px_rgba(15,23,42,0.06)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:gap-5 lg:px-8">
        {/* Zone 1: Menu Sidebar Trigger + Official New Asia Logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu sidebar"
            aria-expanded={isSidebarOpen}
            data-testid="open-menu-sidebar-btn"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] shrink-0"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <a
            href="#top"
            className="inline-flex items-center whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
            aria-label="NEW ASIA VEHICLE Home"
          >
            <BrandLogo variant="navbar" darkSurface={false} />
          </a>
        </div>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-sm font-semibold text-slate-600"
        >
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'all')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
          >
            Vehicles
          </a>
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'commercial')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
          >
            3-Wheelers
          </a>
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'scooter')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
          >
            E-Scooters
          </a>
          <a
            href="#vehicles"
            onClick={(e) => handleNavFilter(e, 'adventure')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
          >
            Adventure Bikes
          </a>
          <a
            href="#installment-plan"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
          >
            Installment Plan
          </a>
          <a
            href="#dealerships"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#0F172A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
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
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenAccount('signin')}
            aria-label={user ? 'Open customer account portal' : 'Sign in or sign up'}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] sm:gap-1.5 sm:px-3.5 sm:text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
          >
            <User className="h-3.5 w-3.5 text-[#D32F2F]" aria-hidden="true" />
            <span>{user ? 'Account' : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configure dealership WhatsApp number"
            title="Configure WhatsApp Number"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>

          <a
            href={bookWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
          >
            <MessageCircle className="h-4 w-4 text-[#F87171]" aria-hidden="true" />
            <span>Book on WhatsApp</span>
          </a>
        </div>
      </div>
    </header>
  );
}
