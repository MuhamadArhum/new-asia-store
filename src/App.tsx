import { useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { AdminConsoleModal } from './components/AdminConsoleModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroShowroom } from './components/HeroShowroom';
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

  const openAuthModal = (tab: 'signin' | 'signup' = 'signin') => {
    setAccountModalState({ open: true, tab });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar
        whatsappNumber={whatsappNumber}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenAccount={openAuthModal}
        onOpenAdmin={() => setAdminConsoleOpen(true)}
        onSelectCategoryFromNav={setActiveCategory}
      />

      <main>
        <HeroShowroom
          selectedCareeraColor={selectedCareeraColor}
          onInspectVehicle={(vehicle) => setSpecsModalVehicle(vehicle)}
        />

        <VehicleCatalog
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          selectedCareeraColor={selectedCareeraColor}
          onSelectCareeraColor={setSelectedCareeraColor}
          whatsappNumber={whatsappNumber}
          onOpenSpecsModal={(vehicle) => setSpecsModalVehicle(vehicle)}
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
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <ShowroomAppShell />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
