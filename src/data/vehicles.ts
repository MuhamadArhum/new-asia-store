import { VehicleModel } from '../utils/dealership';

export const VEHICLE_LINEUP: VehicleModel[] = [
  {
    id: 'six-seater-euro2',
    shortTitle: '6-Seater Euro-2',
    name: 'New Asia 6 Seater Open Double Light (Euro-2)',
    category: 'commercial',
    categoryLabel: 'Commercial Rickshaw',
    badgeText: 'Euro-2',
    badgeTone: 'amber',
    tagline: 'Spacious, Comfortable, Profitable',
    pricePkr: 645000,
    priceNote: 'Indicative Ex-Showroom PKR',
    heroSummary:
      'Built for high-yield passenger transport across Pakistani urban and intercity routes with water-cooled reliability.',
    highlights: [
      '4-Stroke Water Cooled Single Cylinder Engine',
      'Transmission: 4 Forward + 1 Reverse',
      'Hydraulic Disc Brake (Rear) & 650 KG Load Capacity',
      'Double Headlight Design for Night Visibility',
    ],
    heroMetrics: [
      { label: 'Engine', value: 'Water-Cooled 4-Stroke' },
      { label: 'Gearbox', value: '4 Forward + 1 Reverse' },
      { label: 'Payload', value: '650 KG Rated' },
    ],
    // Image slot: #img-6seater — replace imageSrc with your local vehicle photo when ready
    imageSlotId: 'img-6seater',
    imageSrc: '/src/assets/images/vehicle_6seater_euro2_1796384554923.jpg',
    imageAlt: 'New Asia 6 Seater Open Double Light Euro-2 commercial passenger rickshaw',
    specs: [
      { label: 'Engine Type', value: '4-Stroke Water Cooled Single Cylinder (Euro-2)' },
      { label: 'Transmission', value: '4 Forward + 1 Reverse Heavy-Duty Gearbox' },
      { label: 'Rear Braking System', value: 'Hydraulic Disc Brake (Rear)' },
      { label: 'Seating Configuration', value: '6-Passenger Open Canopy Layout' },
      { label: 'Load Capacity', value: '650 KG' },
      { label: 'Lighting System', value: 'Twin High-Intensity Double Headlight Design' },
      { label: 'Chassis & Suspension', value: 'Reinforced Tubular Frame with Dual Shock Absorbers' },
      { label: 'Cooling System', value: 'Pressurized Radiator Water Cooling' },
    ],
  },
  {
    id: 'ramza-zs200zk',
    shortTitle: 'RAMZA ZS200ZK Electric',
    name: 'New Asia RAMZA ZS200ZK (Electric Rickshaw)',
    category: 'electric',
    categoryLabel: 'Electric Mobility',
    badgeText: 'Zero Emissions',
    badgeTone: 'emerald',
    tagline: 'Full Powering. Infinite Possibilities — Zero Emissions',
    pricePkr: 785000,
    priceNote: 'Indicative Ex-Showroom PKR',
    heroSummary:
      'Next-generation electric urban mobility engineered to eliminate daily petrol bills while delivering instant commercial torque.',
    highlights: [
      '100% Electric Drivetrain — Instant Torque',
      'Zero Fuel Cost & Zero Tailpipe Emissions',
      'Heavy-Duty All-Weather Enclosed Cabin',
      'High-Torque Urban Commercial Performance',
    ],
    heroMetrics: [
      { label: 'Drivetrain', value: '100% Electric' },
      { label: 'Fuel Cost', value: 'Zero Petrol' },
      { label: 'Cabin', value: 'All-Weather Enclosed' },
    ],
    // Image slot: #img-ramza-ev — replace imageSrc with your local vehicle photo when ready
    imageSlotId: 'img-ramza-ev',
    imageSrc: '/src/assets/images/vehicle_ramza_electric_1796384555494.jpg',
    imageAlt: 'New Asia RAMZA ZS200ZK electric zero-emission passenger and cargo rickshaw',
    specs: [
      { label: 'Powertrain', value: '100% Electric Brushless High-Torque Drivetrain' },
      { label: 'Emissions & Fuel', value: 'Zero Tailpipe Emissions / Zero Petrol Expense' },
      { label: 'Cabin Architecture', value: 'Heavy-Duty All-Weather Steel & Glass Cabin' },
      { label: 'Urban Torque Profile', value: 'High-Torque Commercial Grade Climbing Power' },
      { label: 'Charging Interface', value: 'Standard Home & Commercial Depot AC Charging' },
      { label: 'Lighting & Visibility', value: 'Multi-Reflector LED Headlamps & Wiper System' },
      { label: 'Suspension Tuning', value: 'Heavy-Duty Pakistani Road Leaf & Coil Setup' },
      { label: 'Operating Cost', value: 'Up to 75% Lower Per-KM Cost vs Fuel Rickshaws' },
    ],
  },
  {
    id: 'careera-250',
    shortTitle: 'CAREERA 250CC',
    name: 'New Asia CAREERA 250CC (Adventure Touring Bike)',
    category: 'adventure',
    categoryLabel: 'Adventure Motorcycles',
    badgeText: 'New Launch',
    badgeTone: 'crimson',
    tagline: 'Your Adventure Partner',
    pricePkr: 1150000,
    priceNote: 'Indicative Ex-Showroom PKR',
    heroSummary:
      'Long-travel adventure touring machine purpose-built for Pakistan’s northern highways, gravel passes, and daily tarmac.',
    highlights: [
      '250CC High-Performance Touring Engine',
      'Inverted Front Forks & Dual-Sport Spoked Tires',
      'Tall Touring Windscreen, Crash Guards & Skid Plate',
      'Optional Touring Panniers & Top Box Mounting Ready',
    ],
    heroMetrics: [
      { label: 'Displacement', value: '250CC Touring' },
      { label: 'Suspension', value: 'Inverted USD Forks' },
      { label: 'Protection', value: 'Guards + Skid Plate' },
    ],
    // Image slot: #img-careera-red (default) — see colorVariants for #img-careera-green & #img-careera-yellow
    imageSlotId: 'img-careera-red',
    imageSrc: '/src/assets/images/vehicle_careera_red_1796384557968.jpg',
    imageAlt: 'New Asia CAREERA 250CC adventure touring motorcycle in Crimson Red and Matte Grey',
    specs: [
      { label: 'Engine Displacement', value: '250CC High-Performance Single Cylinder' },
      { label: 'Front Suspension', value: 'Inverted (USD) Long-Travel Front Forks' },
      { label: 'Wheels & Tires', value: 'Dual-Sport Spoked Rims with All-Terrain Tires' },
      { label: 'Wind Protection', value: 'Tall Aerodynamic Touring Windscreen' },
      { label: 'Armor & Protection', value: 'Tubular Engine Crash Guards & Aluminum Skid Plate' },
      { label: 'Luggage Readiness', value: 'Optional Touring Panniers & Top Box Rack Support' },
      { label: 'Braking System', value: 'Front & Rear Hydraulic Disc Brakes' },
      { label: 'Rider Ergonomics', value: 'Upright Long-Distance Adventure Stance' },
    ],
    colorVariants: [
      {
        id: 'red',
        name: 'Crimson Red & Matte Grey',
        swatchHex: '#D32F2F',
        accentHex: '#F59E0B',
        forkNote: 'With Gold Inverted Forks',
        // Image slot: #img-careera-red
        imageSlotId: 'img-careera-red',
        imageSrc: '/src/assets/images/vehicle_careera_red_1796384557968.jpg',
        imageAlt:
          'New Asia CAREERA 250CC in Crimson Red and Matte Grey with gold inverted front forks',
      },
      {
        id: 'green',
        name: 'Stealth Black & Neon Lime',
        swatchHex: '#1E293B',
        accentHex: '#A3E635',
        forkNote: 'With Neon Green Crash Guards & Rim Stripes',
        // Image slot: #img-careera-green
        imageSlotId: 'img-careera-green',
        imageSrc: '/src/assets/images/vehicle_careera_green_1796384557868.jpg',
        imageAlt:
          'New Asia CAREERA 250CC in Stealth Black and Neon Lime with neon green crash guards and rim stripes',
      },
      {
        id: 'yellow',
        name: 'Racing Yellow & Silver',
        swatchHex: '#FACC15',
        accentHex: '#94A3B8',
        forkNote: 'With Brushed Silver Fairing & Luggage Rack',
        // Image slot: #img-careera-yellow
        imageSlotId: 'img-careera-yellow',
        imageSrc: '/src/assets/images/vehicle_careera_yellow_1796384558230.jpg',
        imageAlt:
          'New Asia CAREERA 250CC in Racing Yellow and Silver adventure touring livery',
      },
    ],
  },
];
