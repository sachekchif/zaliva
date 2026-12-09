// The one file to edit for drinks, prices and contact details.

export type SizeId = 'big' | 'small';
export interface Size { id: SizeId; label: string; price: number; image: string; volume?: string }
export interface Product {
  id: string;
  name: string;
  blurb: string;
  range: 'main' | 'kids';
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
    id: 'kids-girl',
    name: 'Zaliva Kids, pink bottle',
    blurb: 'Tiger nut drink with an affirmation on every bottle.',
    range: 'kids',
    ingredients,
    sizes: [{ id: 'small', label: 'One size', price: 1200, image: '/art/kids-girl.png' }],
  },
  {
    id: 'kids-boy',
    name: 'Zaliva Kids, blue bottle',
    blurb: 'Tiger nut drink with an affirmation on every bottle.',
    range: 'kids',
    ingredients,
    sizes: [{ id: 'small', label: 'One size', price: 1200, image: '/art/kids-boy.png' }],
  },
];
