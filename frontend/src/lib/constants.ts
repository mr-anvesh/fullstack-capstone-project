export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:8080`
    : (process.env.INTERNAL_API_URL || process.env.BACKEND_URL || 'http://localhost:8080'));

export const PROPERTY_TYPES = [
  'APARTMENT',
  'HOUSE',
  'VILLA',
  'CABIN',
  'COTTAGE',
  'STUDIO',
  'LOFT',
  'BUNGALOW',
  'UNIQUE',
];

export const CATEGORIES = [
  { id: 'all', label: 'All', icon: '🏠' },
  { id: 'Goa', label: 'Goa', icon: '🏖️' },
  { id: 'Jaipur', label: 'Jaipur', icon: '🏰' },
  { id: 'Manali', label: 'Manali', icon: '🏔️' },
  { id: 'Kerala', label: 'Kerala', icon: '🌴' },
  { id: 'Agra', label: 'Agra', icon: '🕌' },
  { id: 'Varanasi', label: 'Varanasi', icon: '🪔' },
  { id: 'Udaipur', label: 'Udaipur', icon: '⛵' },
  { id: 'Shimla', label: 'Shimla', icon: '🌲' },
  { id: 'Rishikesh', label: 'Rishikesh', icon: '🧘' },
  { id: 'Ladakh', label: 'Ladakh', icon: '⛰️' },
  { id: 'Mumbai', label: 'Mumbai', icon: '🌆' },
  { id: 'Ooty', label: 'Ooty', icon: '🫖' },
  { id: 'Darjeeling', label: 'Darjeeling', icon: '🚞' },
];

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  Goa: { lat: 15.2993, lng: 74.1240 },
  Jaipur: { lat: 26.9124, lng: 75.7873 },
  Manali: { lat: 32.2432, lng: 77.1892 },
  Kerala: { lat: 9.9312, lng: 76.2673 },
  Agra: { lat: 27.1767, lng: 78.0081 },
  Varanasi: { lat: 25.3176, lng: 82.9739 },
  Udaipur: { lat: 24.5854, lng: 73.7125 },
  Shimla: { lat: 31.1048, lng: 77.1734 },
  Rishikesh: { lat: 30.0869, lng: 78.2676 },
  Ladakh: { lat: 34.1526, lng: 77.5771 },
  Mumbai: { lat: 19.0760, lng: 72.8777 },
  Ooty: { lat: 11.4102, lng: 76.6950 },
  Darjeeling: { lat: 27.0410, lng: 88.2663 },
  'New York': { lat: 40.7128, lng: -74.0060 },
  London: { lat: 51.5074, lng: -0.1278 },
  Paris: { lat: 48.8566, lng: 2.3522 },
  Tokyo: { lat: 35.6762, lng: 139.6503 },
};

export const DEMO_CREDENTIALS = {
  host: {
    name: 'Aarav Mehta',
    email: 'host@stay-demo.example',
    password: 'DemoStay!2026',
    role: 'HOST' as const,
  },
  guest: {
    name: 'Mira Shah',
    email: 'guest@stay-demo.example',
    password: 'DemoStay!2026',
    role: 'GUEST' as const,
  },
};
