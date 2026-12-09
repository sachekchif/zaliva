// The one file to edit for drinks, prices and contact details.

export type SizeId = 'big' | 'small';
export interface Size { id: SizeId; label: string; price: number; image: string; volume?: string }
export interface Product {
  id: string;
  name: string;
  blurb: string;
  range: 'main' | 'kids' | 'zobo';
  ingredients: string[];
  sizes: Size[];
}

export const site: {
  whatsapp: string;
  instagram: string;
  samplePrices: boolean;
  sampleArt: boolean;
  maker: null | { name: string; story: string; photo: string };
} = {
  whatsapp: '',      // the number that receives orders, e.g. '0801 234 5678'
  instagram: '',     // account name without the @
  samplePrices: true, // set to false once the prices below are real
  sampleArt: true,   // set to false once real bottle photos are in public/art
  maker: null,       // { name, story, photo: '/art/maker.jpg' }
};

// The crew: where we are, how many places and bottles are left, and where we go next.
// The numbers are placeholders; change them as the crew fills up.
export type AreaStatus = 'live' | 'next' | 'soon';
// center and radiusKm decide whether an address counts as being in the area.
export const areas: { name: string; status: AreaStatus; center: [number, number]; radiusKm: number; places?: { taken: number; total: number }; bottles?: { left: number; total: number } }[] = [
  { name: 'Ikeja', center: [6.6018, 3.3515], radiusKm: 7, status: 'live', places: { taken: 62, total: 100 }, bottles: { left: 138, total: 300 } },
  { name: 'Lekki', center: [6.4698, 3.5852], radiusKm: 12, status: 'next', places: { taken: 14, total: 100 } },
  { name: 'Victoria Island', center: [6.4281, 3.4219], radiusKm: 5, status: 'soon' },
  { name: 'Ikoyi', center: [6.4549, 3.4246], radiusKm: 5, status: 'soon' },
  { name: 'Yaba', center: [6.5095, 3.3711], radiusKm: 5, status: 'soon' },
  { name: 'Surulere', center: [6.5010, 3.3568], radiusKm: 5, status: 'soon' },
  { name: 'Maryland', center: [6.5667, 3.3667], radiusKm: 5, status: 'soon' },
];

// Words about what the ingredients do for a child. Leave empty until each line has been checked with NAFDAC.
export const claims: Record<string, string> = {};
// Real words from real parents, with their first name: { who: 'Ada', words: '...' }. Shown on the Kids page once filled.
export const quotes: { who: string; words: string }[] = [];

const ingredients = ['Tiger nuts', 'Dates', 'Coconut', 'Ginger', 'Cinnamon'];

export const products: Product[] = [
  {
    id: 'tiger-nut',
    name: 'Tiger Nut Drink',
    blurb: 'Creamy tiger nut, sweetened with dates, with coconut, ginger and cinnamon.',
    range: 'main',
    ingredients,
    sizes: [
      { id: 'big', label: '600ml', volume: '600ml', price: 2500, image: '/art/bottle-front.webp' },
      { id: 'small', label: '500ml', volume: '500ml', price: 1500, image: '/art/bottle-front.webp' },
    ],
  },
  {
    id: 'zobo',
    name: 'Zobo',
    blurb: 'Deep red hibiscus Zobo, sealed in a pouch and served ice cold.',
    range: 'zobo',
    ingredients: [],
    sizes: [
      { id: 'big', label: '600ml', volume: '600ml', price: 2000, image: '/art/zobo-pouch.webp' },
      { id: 'small', label: '500ml', volume: '500ml', price: 1500, image: '/art/zobo-pouch.webp' },
    ],
  },
  {
    id: 'kids-girl',
    name: 'Zaliva Kids, pink bottle',
    blurb: 'Tiger nut drink with an affirmation on every bottle.',
    range: 'kids',
    ingredients,
    sizes: [{ id: 'small', label: 'One size', price: 1200, image: '/art/kid-girl.webp' }],
  },
  {
    id: 'kids-boy',
    name: 'Zaliva Kids, blue bottle',
    blurb: 'Tiger nut drink with an affirmation on every bottle.',
    range: 'kids',
    ingredients,
    sizes: [{ id: 'small', label: 'One size', price: 1200, image: '/art/kid-boy.webp' }],
  },
];
