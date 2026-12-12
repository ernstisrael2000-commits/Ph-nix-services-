// Images locales assorties aux produits et services Phénix Services.
// Elles remplacent les images génériques (picsum) ou cassées, tout en
// respectant une vraie image personnalisée définie par l'admin.

const KNOWN_IMAGES: Array<{ keywords: string[]; image: string }> = [
  { keywords: ['boostage', 'boost'], image: '/images/boostage-social.svg' },
  { keywords: ['paypal'], image: '/images/paypal.svg' },
  { keywords: ['adsence', 'adsense'], image: '/images/adsense.svg' },
  { keywords: ['mastercard'], image: '/images/mastercard.svg' },
  { keywords: ['visa'], image: '/images/visa.svg' },
  { keywords: ['amazon'], image: '/images/amazon.svg' },
  { keywords: ['apple', 'itunes', 'app store'], image: '/images/apple.svg' },
  { keywords: ['google play'], image: '/images/google-play.svg' },
  { keywords: ['netflix'], image: '/images/netflix.svg' },
  { keywords: ['spotify'], image: '/images/spotify.svg' },
  { keywords: ['colis', 'expédition', 'expedition', 'shipping', 'fret'], image: '/images/colis.svg' },
  { keywords: ['recharge', 'moncash', 'natcash'], image: '/images/recharge.svg' },
];

// Services dont l'image distante actuelle est générique ou cassée :
// l'image locale assortie prend toujours le dessus.
const ALWAYS_OVERRIDE = ['boostage', 'paypal', 'adsence', 'adsense'];

function normalize(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function resolveServiceImage(name?: string, image?: string): string {
  const n = normalize(name || '');
  const match = KNOWN_IMAGES.find(entry =>
    entry.keywords.some(keyword => n.includes(normalize(keyword)))
  );
  const isGeneric = !image || image.includes('picsum.photos');
  const mustOverride = ALWAYS_OVERRIDE.some(keyword => n.includes(keyword));
  if (match && (isGeneric || mustOverride)) return match.image;
  return image || match?.image || '/images/recharge.svg';
}
