import { useEffect, useState } from 'react';
import {
  Box,
  Calculator,
  ChevronDown,
  MapPin,
  MessageCircle,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  VehicleCategory,
  buildWhatsAppUrl,
  formatPKR,
} from '../utils/dealership';
import { BrandLogo } from './BrandLogo';

interface MenuSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  whatsappNumber: string;
  onSelectCategory: (category: VehicleCategory) => void;
  onSelectVehicle3D: (vehicleId: string) => void;
  onOpenAccount: (tab?: 'signin' | 'signup') => void;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
}

type DropdownGroupId =
  | 'lineup'
  | 'commercial'
  | 'scooters'
  | 'adventure'
  | 'financing'
  | 'account';

export function MenuSidebar({
  isOpen,
  onClose,
  whatsappNumber,
  onSelectCategory,
  onSelectVehicle3D,
  onOpenAccount,
  onOpenSettings,
  onOpenAdmin,
}: MenuSidebarProps) {
  const { vehicles, user, isAdmin } = useFirebase();
  const [openGroups, setOpenGroups] = useState<Record<DropdownGroupId, boolean>>({
    lineup: true,
    commercial: true,
    scooters: false,
    adventure: false,
    financing: true,
    account: false,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const toggleGroup = (id: DropdownGroupId) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const commercialVehicles = vehicles.filter(
    (v) => v.category === 'commercial' || v.category === 'electric',
  );
  const scooterVehicles = vehicles.filter((v) => v.category === 'scooter');
  const adventureVehicles = vehicles.filter((v) => v.category === 'adventure');

  const bookWhatsAppUrl = buildWhatsAppUrl(
    whatsappNumber,
    'Assalam-o-Alaikum NEW ASIA VEHICLE, I would like to book a vehicle or inquire about dealership pricing in Pakistan.',
  );

  const navigateToSection = (sectionId: string) => {
    onClose();
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navigateToCategory = (category: VehicleCategory) => {
    onSelectCategory(category);
    onClose();
    const el = document.getElementById('vehicles');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const inspectModelIn3D = (vehicleId: string) => {
    onClose();
    onSelectVehicle3D(vehicleId);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Showroom navigation menu sidebar"
          data-testid="menu-sidebar-dialog"
          className="fixed inset-0 z-50 flex"
        >
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/45"
          />

          {/* Slide-Over Sidebar Panel */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-[310px] max-w-[88vw] flex-col border-r border-slate-200 bg-white text-[#0F172A] shadow-2xl sm:w-[360px]"
          >
            {/* Sidebar Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToSection('top');
                }}
                aria-label="NEW ASIA VEHICLE 3D Showroom Home"
                className="inline-flex items-center whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
              >
                <BrandLogo variant="navbar" darkSurface={false} />
              </a>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu sidebar"
                data-testid="close-menu-sidebar-btn"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] shrink-0"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Dropdown Menu Tree */}
            <nav
              aria-label="Sidebar menu navigation"
              className="flex-1 overflow-y-auto px-4 py-4"
            >
              {/* Primary 3D Showroom Shortcuts */}
              <div className="space-y-1 border-b border-slate-200 pb-4">
                <button
                  type="button"
                  onClick={() => navigateToSection('top')}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Box className="h-4 w-4 text-[#D32F2F]" aria-hidden="true" />
                    <span>3D Assembly Stage</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToCategory('all')}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                >
                  <span className="whitespace-nowrap">All Showroom Vehicles</span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {vehicles.length} Models
                  </span>
                </button>
              </div>

              {/* Dropdown Group 1: Vehicle Lineup & Nested Category Dropdowns */}
              <div className="border-b border-slate-200 py-3">
                <button
                  type="button"
                  aria-expanded={openGroups.lineup}
                  onClick={() => toggleGroup('lineup')}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold tracking-wider uppercase text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                >
                  <span>Vehicle Categories</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                      openGroups.lineup ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {openGroups.lineup && (
                  <div className="mt-1.5 space-y-1 pl-2">
                    {/* Commercial 3-Wheelers Sub-Dropdown */}
                    <div>
                      <button
                        type="button"
                        aria-expanded={openGroups.commercial}
                        onClick={() => toggleGroup('commercial')}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                      >
                        <span className="whitespace-nowrap">3-Wheelers &amp; Electric</span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                            openGroups.commercial ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {openGroups.commercial && (
                        <div className="mt-1 space-y-0.5 border-l border-slate-200 pl-3 ml-3">
                          <button
                            type="button"
                            onClick={() => navigateToCategory('commercial')}
                            className="block w-full rounded-md px-2.5 py-2 text-left text-xs font-semibold text-[#D32F2F] hover:bg-red-50"
                          >
                            View All Commercial Rickshaws
                          </button>
                          {commercialVehicles.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => inspectModelIn3D(item.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                            >
                              <span className="truncate font-medium">
                                {item.shortTitle}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                                {formatPKR(item.pricePkr)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Electric Scooters Sub-Dropdown */}
                    <div>
                      <button
                        type="button"
                        aria-expanded={openGroups.scooters}
                        onClick={() => toggleGroup('scooters')}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                      >
                        <span className="whitespace-nowrap">
                          Electric Scooters ({scooterVehicles.length})
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                            openGroups.scooters ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {openGroups.scooters && (
                        <div className="mt-1 space-y-0.5 border-l border-slate-200 pl-3 ml-3">
                          <button
                            type="button"
                            onClick={() => navigateToCategory('scooter')}
                            className="block w-full rounded-md px-2.5 py-2 text-left text-xs font-semibold text-[#D32F2F] hover:bg-red-50"
                          >
                            View All Ramza E-Scooters
                          </button>
                          {scooterVehicles.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => inspectModelIn3D(item.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                            >
                              <span className="truncate font-medium">
                                {item.shortTitle}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                                {formatPKR(item.pricePkr)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Adventure Bikes Sub-Dropdown */}
                    <div>
                      <button
                        type="button"
                        aria-expanded={openGroups.adventure}
                        onClick={() => toggleGroup('adventure')}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                      >
                        <span className="whitespace-nowrap">Adventure Touring Bikes</span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                            openGroups.adventure ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {openGroups.adventure && (
                        <div className="mt-1 space-y-0.5 border-l border-slate-200 pl-3 ml-3">
                          <button
                            type="button"
                            onClick={() => navigateToCategory('adventure')}
                            className="block w-full rounded-md px-2.5 py-2 text-left text-xs font-semibold text-[#D32F2F] hover:bg-red-50"
                          >
                            View Adventure Lineup
                          </button>
                          {adventureVehicles.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => inspectModelIn3D(item.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                            >
                              <span className="truncate font-medium">
                                {item.shortTitle}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                                {formatPKR(item.pricePkr)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Dropdown Group 2: Financing & Dealerships */}
              <div className="border-b border-slate-200 py-3">
                <button
                  type="button"
                  aria-expanded={openGroups.financing}
                  onClick={() => toggleGroup('financing')}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold tracking-wider uppercase text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                >
                  <span>Financing &amp; Bookings</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                      openGroups.financing ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {openGroups.financing && (
                  <div className="mt-1.5 space-y-1 pl-2">
                    <button
                      type="button"
                      onClick={() => navigateToSection('installment-plan')}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                    >
                      <Calculator
                        className="h-4 w-4 text-[#D32F2F] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">PKR Installment Plan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToSection('dealerships')}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                    >
                      <MapPin
                        className="h-4 w-4 text-[#D32F2F] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">Test Ride &amp; Dealerships</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Dropdown Group 3: Account & Settings */}
              <div className="py-3">
                <button
                  type="button"
                  aria-expanded={openGroups.account}
                  onClick={() => toggleGroup('account')}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold tracking-wider uppercase text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                >
                  <span>Account &amp; Dealership Desk</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                      openGroups.account ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {openGroups.account && (
                  <div className="mt-1.5 space-y-1 pl-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAccount('signin');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                    >
                      <User
                        className="h-4 w-4 text-[#D32F2F] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">
                        {user ? 'Customer Account Portal' : 'Sign In / Sign Up'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0F172A]"
                    >
                      <Settings
                        className="h-4 w-4 text-slate-500 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">
                        WhatsApp Desk Number
                      </span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAdmin();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-50"
                      >
                        <Shield
                          className="h-4 w-4 text-amber-600 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="whitespace-nowrap">Admin Console</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </nav>

            {/* Sidebar Sticky Bottom CTA */}
            <div className="border-t border-slate-200 bg-white p-4">
              <a
                href={bookWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D32F2F] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B71C1C] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Book on WhatsApp</span>
              </a>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
