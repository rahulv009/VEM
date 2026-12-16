const STALLS = [
  {
    id: 'nike-pavilion',
    boothCode: 'Stall A-1 • Left Track',
    name: 'Nike',
    category: 'Running & Walking Footwear',
    sportType: 'running',
    tagline: 'Cushioned running shoes, daily walking sneakers, and breathable athletic gear.',
    accentHex: '#ea580c',
    secondaryHex: '#18222f',
    position: { x: -8.5, z: -11.0 },
    facingAngle: Math.PI / 2,
    viewPoint: { x: -4.2, z: -11.0, lookX: -8.5, lookZ: -11.0 },
    overview:
      'Nike showcases soft-cushioned running and walking shoes, supportive daily trainers, and lightweight breathable sportswear built for comfortable movement.',
    offerings: [
      'Air-Cushioned Running & Walking Shoes',
      'Easy-Slip Daily Comfort Trainers',
      'Dri-FIT Breathable Jerseys & Tracksuits',
      'Lightweight Morning Walk & Gym Gear',
    ],
    repNote:
      '“Welcome to Nike! Check out our cushioned running and walking footwear on display—built for gentle all-day support.”',
    contact: 'care@nike-sportsexpo.example • Left Track, Stall A-1',
  },
  {
    id: 'adidas-pavilion',
    boothCode: 'Stall A-2 • Left Track',
    name: 'Adidas',
    category: 'Football, Cricket & Team Sports',
    sportType: 'football',
    tagline: 'Match footballs, team jerseys, cricket gear, and classic 3-stripe trainers.',
    accentHex: '#2563eb',
    secondaryHex: '#f1f5f9',
    position: { x: -8.5, z: 0.0 },
    facingAngle: Math.PI / 2,
    viewPoint: { x: -4.2, z: 0.0, lookX: -8.5, lookZ: 0.0 },
    overview:
      'Adidas presents championship footballs, breathable cricket and football jerseys, turf shoes, and classic everyday athletic footwear.',
    offerings: [
      'Pro Match Footballs & Training Balls',
      'Official Team Jerseys & Breathable Kits',
      'Grip-Sole Turf & Court Shoes',
      'Classic Comfort Track Pants & Jackets',
    ],
    repNote:
      '“Welcome to Adidas! Take a closer look at our tournament match football and lightweight team wear.”',
    contact: 'support@adidas-sportsexpo.example • Left Track, Stall A-2',
  },
  {
    id: 'puma-pavilion',
    boothCode: 'Stall A-3 • Left Track',
    name: 'Puma',
    category: 'Motorsport, Sprint & Fitness',
    sportType: 'fitness',
    tagline: 'Lightweight sprint trainers, gym essentials, and sporty everyday apparel.',
    accentHex: '#dc2626',
    secondaryHex: '#1e293b',
    position: { x: -8.5, z: 11.0 },
    facingAngle: Math.PI / 2,
    viewPoint: { x: -4.2, z: 11.0, lookX: -8.5, lookZ: 11.0 },
    overview:
      'Puma highlights agile fitness trainers, motorsport-inspired walking shoes, gym duffel bags, and comfortable activewear for every age.',
    offerings: [
      'SoftFoam+ Everyday Walking & Gym Shoes',
      'Lightweight Sprint & Jogging Footwear',
      'Sport Duffel Bags & Training Caps',
      'Stretch-Comfort Fitness Polos & Shorts',
    ],
    repNote:
      '“Hello and welcome to Puma! Our SoftFoam+ footwear is designed for effortless step-in comfort.”',
    contact: 'hello@puma-sportsexpo.example • Left Track, Stall A-3',
  },
  {
    id: 'decathlon-pavilion',
    boothCode: 'Stall B-1 • Right Track',
    name: 'Decathlon',
    category: 'Cycling, Camping & Outdoor Sports',
    sportType: 'cycling',
    tagline: 'All-in-one family sports gear, touring cycles, trekking, and outdoor fitness.',
    accentHex: '#0284c7',
    secondaryHex: '#f8fafc',
    position: { x: 8.5, z: -11.0 },
    facingAngle: -Math.PI / 2,
    viewPoint: { x: 4.2, z: -11.0, lookX: 8.5, lookZ: -11.0 },
    overview:
      'Decathlon brings accessible sports equipment for the whole family—from comfort hybrid bicycles and walking poles to yoga mats and outdoor gear.',
    offerings: [
      'Comfort Hybrid & City Touring Bicycles',
      'Cushioned Yoga & Stretching Mats',
      'Lightweight Walking & Trekking Backpacks',
      'Family Outdoor & Garden Games',
    ],
    repNote:
      '“Welcome to Decathlon! Whether you enjoy gentle morning cycling, yoga, or walking, we have easy gear for everyone.”',
    contact: 'care@decathlon-sportsexpo.example • Right Track, Stall B-1',
  },
  {
    id: 'yonex-pavilion',
    boothCode: 'Stall B-2 • Right Track',
    name: 'Yonex',
    category: 'Badminton, Tennis & Racquet Sports',
    sportType: 'racquet',
    tagline: 'Featherlight badminton racquets, shuttlecocks, court shoes, and tennis gear.',
    accentHex: '#15803d',
    secondaryHex: '#fefce8',
    position: { x: 8.5, z: 0.0 },
    facingAngle: -Math.PI / 2,
    viewPoint: { x: 4.2, z: 0.0, lookX: 8.5, lookZ: 0.0 },
    overview:
      'Yonex showcases ultra-lightweight graphite badminton racquets, tournament feather shuttlecocks, and non-marking indoor court shoes.',
    offerings: [
      'Ultra-Light Graphite Badminton Racquets',
      'Tournament Feather & Nylon Shuttlecocks',
      'Non-Marking Cushion Court Shoes',
      'Tennis Racquets & Comfort Grip Tapes',
    ],
    repNote:
      '“Welcome to Yonex! Badminton is loved by all ages—see our featherlight racquets designed for easy swings.”',
    contact: 'hello@yonex-sportsexpo.example • Right Track, Stall B-2',
  },
  {
    id: 'under-armour-pavilion',
    boothCode: 'Stall B-3 • Right Track',
    name: 'Under Armour',
    category: 'Golf, Training & Recovery Gear',
    sportType: 'golf',
    tagline: 'Performance golf polos, recovery footwear, and breathable training wear.',
    accentHex: '#b45309',
    secondaryHex: '#1e293b',
    position: { x: 8.5, z: 11.0 },
    facingAngle: -Math.PI / 2,
    viewPoint: { x: 4.2, z: 11.0, lookX: 8.5, lookZ: 11.0 },
    overview:
      'Under Armour presents breathable golf and walking polos, cushioned recovery slides, and temperature-regulating activewear for outdoor comfort.',
    offerings: [
      'Breathable Sun-Shield Golf & Club Polos',
      'HOVR Cushioned Walking & Recovery Shoes',
      'Lightweight Sports Caps & Visors',
      'All-Weather Windbreakers & Travel Bags',
    ],
    repNote:
      '“Welcome to Under Armour! Explore our cool-touch golf shirts and cushioned recovery footwear.”',
    contact: 'care@ua-sportsexpo.example • Right Track, Stall B-3',
  },
];

// A photo of a real person behind each stand's counter (demo: free Pexels stock photos,
// see public/staff/CREDITS.txt). Exhibitors can replace or remove it in Host Studio.
export const DEFAULT_STAFF_PHOTOS = {
  'nike-pavilion': { staffPhoto: 'staff/staff-1.webp', staffPhotoFraming: 'knees' },
  'adidas-pavilion': { staffPhoto: 'staff/staff-2.webp', staffPhotoFraming: 'knees' },
  'puma-pavilion': { staffPhoto: 'staff/staff-3.webp', staffPhotoFraming: 'knees' },
  'decathlon-pavilion': { staffPhoto: 'staff/staff-4.webp', staffPhotoFraming: 'waist' },
  'yonex-pavilion': { staffPhoto: 'staff/staff-5.webp', staffPhotoFraming: 'knees' },
  'under-armour-pavilion': { staffPhoto: 'staff/staff-6.webp', staffPhotoFraming: 'knees' },
};

export const FALLBACK_STALLS = STALLS.map((s) => ({ ...s, ...DEFAULT_STAFF_PHOTOS[s.id] }));
