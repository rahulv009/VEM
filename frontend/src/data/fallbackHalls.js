import { FALLBACK_STALLS } from './fallbackStalls';

export const DEFAULT_EVENT = {
  id: 'vem-expo-2026',
  name: 'Global Virtual Expo 2026',
  dates: 'Dec 15 – Dec 18, 2026',
  entryType: 'Free Entry',
  tagline: 'Meet brands from around the world in an interactive 3D exhibition',
  organizer: 'VEM Events',
};

export const HALL_THEMES = [
  { id: 'convention', label: 'Bright Convention Center', bg: '#cbd5e1', trackColor: '#334155' },
  { id: 'luxury-dark', label: 'Luxury Tech Expo', bg: '#090d16', trackColor: '#0f172a' },
  { id: 'outdoor', label: 'Garden Atrium Pavilion', bg: '#bae6fd', trackColor: '#475569' },
  { id: 'sports-dome', label: 'Sports Arena Dome', bg: '#1d242d', trackColor: '#1e3a5f' },
];

export const HALL_LAYOUTS = [
  { id: 'aisle', label: '2-Row Center Aisle' },
  { id: 'u-shape', label: 'U-Shape Plaza' },
  { id: 'ring', label: 'Circular Ring' },
];

export const BOOTH_STYLES = [
  { id: 'canopy', label: 'Classic Canopy' },
  { id: 'island', label: 'Open Island' },
  { id: 'tower', label: 'Tall Banner Tower' },
  { id: 'kiosk', label: 'Compact Kiosk' },
];

export const SPORT_TYPES = [
  { id: 'running', label: 'Footwear / Product' },
  { id: 'football', label: 'Sphere / Globe' },
  { id: 'fitness', label: 'Fitness & Gear' },
  { id: 'cycling', label: 'Mobility / Cycle' },
  { id: 'racquet', label: 'Racquet / Tech' },
  { id: 'golf', label: 'Outdoor / Golf' },
];

export function generateBoothSlots(
  count = 6,
  hallName = 'Exhibition Hall',
  standardPrice = 5000,
  premiumPrice = 10000,
  layoutType = 'aisle'
) {
  const slots = [];
  const safeCount = Math.max(2, Math.min(12, Number(count) || 6));

  for (let i = 0; i < safeCount; i++) {
    let position;
    let facingAngle;
    let viewPoint;
    let sideLabel;
    let code;
    let isPremium = false;

    if (layoutType === 'ring') {
      const radius = Math.max(10.5, safeCount * 1.45);
      const viewRadius = radius - 4.4;
      const angle = (i / safeCount) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const vx = Math.cos(angle) * viewRadius;
      const vz = Math.sin(angle) * viewRadius;

      position = { x, z };
      facingAngle = Math.atan2(-x, -z);
      viewPoint = { x: vx, z: vz, lookX: x, lookZ: z };
      sideLabel = 'Ring';
      code = `R-${i + 1}`;
      isPremium = i % 2 === 0;
    } else if (layoutType === 'u-shape' && safeCount >= 4) {
      const backCount = safeCount >= 6 ? 2 : 1;
      const sideTotal = safeCount - backCount;
      const leftCount = Math.ceil(sideTotal / 2);
      const rightCount = sideTotal - leftCount;

      if (i < leftCount) {
        const z = 8 - i * 9.5;
        position = { x: -8.5, z };
        facingAngle = Math.PI / 2;
        viewPoint = { x: -4.2, z, lookX: -8.5, lookZ: z };
        sideLabel = 'Left Plaza';
        code = `L-${i + 1}`;
        isPremium = i === 0;
      } else if (i < leftCount + backCount) {
        const bIdx = i - leftCount;
        const x = backCount === 1 ? 0 : bIdx === 0 ? -4.2 : 4.2;
        const z = -14.5;
        position = { x, z };
        facingAngle = 0;
        viewPoint = { x, z: z + 4.3, lookX: x, lookZ: z };
        sideLabel = 'Head Plaza';
        code = `H-${bIdx + 1}`;
        isPremium = true;
      } else {
        const rIdx = i - leftCount - backCount;
        const z = 8 - rIdx * 9.5;
        position = { x: 8.5, z };
        facingAngle = -Math.PI / 2;
        viewPoint = { x: 4.2, z, lookX: 8.5, lookZ: z };
        sideLabel = 'Right Plaza';
        code = `R-${rIdx + 1}`;
        isPremium = rIdx === 0;
      }
    } else {
      const perSide = Math.ceil(safeCount / 2);
      const spacing = 11.0;
      const startZ = -((perSide - 1) * spacing) / 2;
      const isLeft = i < perSide;
      const row = isLeft ? i : i - perSide;
      const z = startZ + row * spacing;
      sideLabel = isLeft ? 'Left Track' : 'Right Track';
      code = isLeft ? `A-${row + 1}` : `B-${row + 1}`;
      isPremium = row === 0 || row === perSide - 1;
      position = { x: isLeft ? -8.5 : 8.5, z };
      facingAngle = isLeft ? Math.PI / 2 : -Math.PI / 2;
      viewPoint = { x: isLeft ? -4.2 : 4.2, z, lookX: isLeft ? -8.5 : 8.5, lookZ: z };
    }

    const tier = isPremium ? 'premium' : 'standard';
    const price = isPremium ? Number(premiumPrice) : Number(standardPrice);
    const boothStyles = ['canopy', 'island', 'tower', 'kiosk'];

    slots.push({
      id: `slot-${Date.now()}-${i + 1}`,
      boothCode: `Stall ${code} • ${sideLabel}`,
      name: `Booth ${code}`,
      category: isPremium ? 'Premium Booth' : 'Standard Booth',
      sportType: 'running',
      boothStyle: boothStyles[i % boothStyles.length],
      tier,
      price,
      status: 'available',
      exhibitorEmail: '',
      tagline: `Available ${tier} booth in ${hallName}`,
      accentHex: isPremium ? '#d97706' : '#475569',
      secondaryHex: '#1e293b',
      position,
      facingAngle,
      viewPoint,
      overview: `This ${tier} exhibition stall (${code}) is available for brands to book and customize.`,
      offerings: ['Custom 3D Signage', 'Product Showcase Pedestal'],
      repNote: '“Book this booth from the Exhibitor Portal to showcase your brand here.”',
      contact: 'bookings@vem-expo.example',
      brochureUrl: '',
    });
  }

  return slots;
}

export const FALLBACK_HALLS = [
  {
    id: 'sports-dome-1',
    name: 'Sports & Fitness Hall',
    subtitle: 'Global Sports Brands & Equipment',
    hallTheme: 'sports-dome',
    layoutType: 'aisle',
    trackColor: '#1e3a5f',
    domeBgColor: '#1d242d',
    standardPrice: 5000,
    premiumPrice: 10000,
    stalls: FALLBACK_STALLS.map((s, idx) => ({
      ...s,
      hallId: 'sports-dome-1',
      boothStyle: ['canopy', 'island', 'tower', 'kiosk'][idx % 4],
      tier: idx === 0 || idx === 3 ? 'premium' : 'standard',
      price: idx === 0 || idx === 3 ? 10000 : 5000,
      status: 'booked',
      exhibitorEmail: '',
      brochureUrl: '',
    })),
  },
];

export function buildFairFromTemplate(templateId) {
  if (templateId === 'blank') {
    const hallId = `hall-${Date.now()}`;
    return {
      event: {
        id: `fair-${Date.now()}`,
        name: 'My Custom Virtual Fair 2026',
        dates: 'Custom Dates',
        entryType: 'Free Entry',
        tagline: 'Welcome to our custom 3D virtual exhibition',
        organizer: 'My Organization',
      },
      halls: [
        {
          id: hallId,
          name: 'Main Exhibition Hall',
          subtitle: 'Custom 3D Hall • Ready for Booking',
          hallTheme: 'convention',
          layoutType: 'u-shape',
          trackColor: '#334155',
          standardPrice: 5000,
          premiumPrice: 10000,
          stalls: generateBoothSlots(6, 'Main Exhibition Hall', 5000, 10000, 'u-shape').map((s) => ({
            ...s,
            hallId,
          })),
        },
      ],
    };
  }

  if (templateId === 'tech') {
    const hallId = `hall-tech-${Date.now()}`;
    const brands = [
      { name: 'Nova AI', cat: 'Generative AI & Cloud', color: '#06b6d4', style: 'island', sport: 'racquet' },
      { name: 'FinPulse', cat: 'Digital Banking & UPI', color: '#3b82f6', style: 'tower', sport: 'football' },
      { name: 'RoboWorks', cat: 'Automation & IoT', color: '#8b5cf6', style: 'canopy', sport: 'fitness' },
      { name: 'GreenGrid', cat: 'Clean Energy Tech', color: '#10b981', style: 'kiosk', sport: 'cycling' },
    ];
    const slots = generateBoothSlots(4, 'Tech Innovation Hall', 8000, 15000, 'ring').map((s, idx) => ({
      ...s,
      hallId,
      name: brands[idx].name,
      category: brands[idx].cat,
      accentHex: brands[idx].color,
      boothStyle: brands[idx].style,
      sportType: brands[idx].sport,
      status: 'booked',
      overview: `${brands[idx].name} showcases next-generation solutions in ${brands[idx].cat}.`,
      offerings: ['Live Product Demo', 'Enterprise Consultation'],
      repNote: `“Welcome to ${brands[idx].name}! Ask us about our latest innovations.”`,
    }));

    return {
      event: {
        id: `fair-${Date.now()}`,
        name: 'Global Tech & Startup Expo',
        dates: 'Jan 20 – Jan 23, 2027',
        entryType: 'Free Entry',
        tagline: 'Discover future-ready technology brands in 3D',
        organizer: 'TechExpo Hub',
      },
      halls: [
        {
          id: hallId,
          name: 'Tech Innovation Ring',
          subtitle: 'AI, FinTech & Clean Energy',
          hallTheme: 'luxury-dark',
          layoutType: 'ring',
          trackColor: '#0f172a',
          standardPrice: 8000,
          premiumPrice: 15000,
          stalls: slots,
        },
      ],
    };
  }

  if (templateId === 'realestate') {
    const hallId = `hall-re-${Date.now()}`;
    const brands = [
      { name: 'Skyline Homes', cat: 'Luxury Apartments', color: '#b45309', style: 'tower' },
      { name: 'Green Villas', cat: 'Senior-Friendly Townships', color: '#15803d', style: 'canopy' },
      { name: 'Metro Plaza', cat: 'Commercial Spaces', color: '#1d4ed8', style: 'island' },
      { name: 'Smart Living', cat: 'Home Automation', color: '#0f766e', style: 'kiosk' },
    ];
    const slots = generateBoothSlots(4, 'Property & Homes Pavilion', 6000, 12000, 'u-shape').map((s, idx) => ({
      ...s,
      hallId,
      name: brands[idx].name,
      category: brands[idx].cat,
      accentHex: brands[idx].color,
      boothStyle: brands[idx].style,
      status: 'booked',
      overview: `${brands[idx].name} presents thoughtfully designed ${brands[idx].cat.toLowerCase()}.`,
      offerings: ['Floorplan Walkthrough', 'Booking Offers'],
      repNote: `“Welcome to ${brands[idx].name}! Explore our latest projects.”`,
    }));

    return {
      event: {
        id: `fair-${Date.now()}`,
        name: 'Home & Property Fair 2026',
        dates: 'Feb 5 – Feb 8, 2027',
        entryType: 'Free Entry',
        tagline: 'Explore top builders and dream homes in 3D',
        organizer: 'Realty Fair India',
      },
      halls: [
        {
          id: hallId,
          name: 'Garden Property Plaza',
          subtitle: 'Homes, Villas & Commercial',
          hallTheme: 'outdoor',
          layoutType: 'u-shape',
          trackColor: '#475569',
          standardPrice: 6000,
          premiumPrice: 12000,
          stalls: slots,
        },
      ],
    };
  }

  return { event: DEFAULT_EVENT, halls: FALLBACK_HALLS };
}
