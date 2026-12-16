import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AccountModal } from './components/AccountModal';
import { AdminConsoleModal } from './components/AdminConsoleModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroShowroom } from './components/HeroShowroom';
import { MenuSidebar } from './components/MenuSidebar';
import { Navbar } from './components/Navbar';
import { VehicleCatalog } from './components/VehicleCatalog';
import { VehicleSpecsModal } from './components/VehicleSpecsModal';
import { WhatsAppSettingsModal } from './components/WhatsAppSettingsModal';
import { WhyNewAsiaAndBooking } from './components/WhyNewAsiaAndBooking';
import {
  FirebaseProvider,
  ShowroomVehicle,
  useFirebase,
} from './contexts/FirebaseContext';
import { CareeraColorId, VehicleCategory } from './utils/dealership';

function ShowroomAppShell() {
  const { whatsappNumber, setLocalWhatsAppNumber } = useFirebase();

  const [heroVehicleId, setHeroVehicleId] = useState<string>('careera-250');
  const [activeCategory, setActiveCategory] = useState<VehicleCategory>('all');
  const [selectedCareeraColor, setSelectedCareeraColor] =
    useState<CareeraColorId>('red');
  const [specsModalVehicle, setSpecsModalVehicle] =
    useState<ShowroomVehicle | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountModalState, setAccountModalState] = useState<{
    open: boolean;
    tab: 'signin' | 'signup';
  }>({ open: false, tab: 'signin' });
  const [adminConsoleOpen, setAdminConsoleOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openAuthModal = (tab: 'signin' | 'signup' = 'signin') => {
    setAccountModalState({ open: true, tab });
  };

  const handleViewIn3D = (vehicleId: string) => {
    setHeroVehicleId(vehicleId);
    const heroEl = document.getElementById('top');
    if (heroEl) {
      heroEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const anyModalOpen =
    Boolean(specsModalVehicle) ||
    settingsOpen ||
    accountModalState.open ||
    adminConsoleOpen ||
    sidebarOpen;

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0F172A]">
      <Navbar
        whatsappNumber={whatsappNumber}
        isSidebarOpen={sidebarOpen}
        onOpenSidebar={() => setSidebarOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAccount={openAuthModal}
        onOpenAdmin={() => setAdminConsoleOpen(true)}
        onSelectCategoryFromNav={setActiveCategory}
      />

      <main>
        <HeroShowroom
          activeHeroId={heroVehicleId}
          onSelectHeroVehicle={setHeroVehicleId}
          selectedCareeraColor={selectedCareeraColor}
          onSelectCareeraColor={setSelectedCareeraColor}
          paused3D={anyModalOpen}
          onInspectVehicle={(vehicle) => setSpecsModalVehicle(vehicle)}
        />

        <VehicleCatalog
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          selectedCareeraColor={selectedCareeraColor}
          onSelectCareeraColor={setSelectedCareeraColor}
          whatsappNumber={whatsappNumber}
          onOpenSpecsModal={(vehicle) => setSpecsModalVehicle(vehicle)}
          onViewIn3D={handleViewIn3D}
          onRequireAuth={() => openAuthModal('signup')}
        />

        <WhyNewAsiaAndBooking
          whatsappNumber={whatsappNumber}
          selectedCareeraColor={selectedCareeraColor}
          onSelectCareeraColor={setSelectedCareeraColor}
          onOpenAuth={openAuthModal}
        />
      </main>

      <Footer whatsappNumber={whatsappNumber} />

      <VehicleSpecsModal
        vehicle={specsModalVehicle}
        selectedCareeraColor={selectedCareeraColor}
        onSelectCareeraColor={setSelectedCareeraColor}
        whatsappNumber={whatsappNumber}
        onRequireAuth={() => {
          setSpecsModalVehicle(null);
          openAuthModal('signup');
        }}
        onClose={() => setSpecsModalVehicle(null)}
      />

      <WhatsAppSettingsModal
        isOpen={settingsOpen}
        currentNumber={whatsappNumber}
        onSaveNumber={setLocalWhatsAppNumber}
        onClose={() => setSettingsOpen(false)}
      />

      <AccountModal
        isOpen={accountModalState.open}
        initialTab={accountModalState.tab}
        onClose={() =>
          setAccountModalState((prev) => ({ ...prev, open: false }))
        }
        onOpenAdminConsole={() => setAdminConsoleOpen(true)}
      />

      <AdminConsoleModal
        isOpen={adminConsoleOpen}
        onClose={() => setAdminConsoleOpen(false)}
      />

      <MenuSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        whatsappNumber={whatsappNumber}
        onSelectCategory={setActiveCategory}
        onSelectVehicle3D={handleViewIn3D}
        onOpenAccount={openAuthModal}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAdmin={() => setAdminConsoleOpen(true)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <FirebaseProvider>
          <ShowroomAppShell />
        </FirebaseProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
