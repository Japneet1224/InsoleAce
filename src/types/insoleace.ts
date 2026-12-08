export type ProductId = 'eva' | 'mcr';

export type UkFootSize =
  | 'UK 3'
  | 'UK 4'
  | 'UK 5'
  | 'UK 6'
  | 'UK 7'
  | 'UK 8'
  | 'UK 9'
  | 'UK 10'
  | 'UK 11'
  | 'UK 12';

export interface ProductVariation {
  id: number;
  sku: string;
  gender: 'Unisex';
  footSize: UkFootSize;
  colour?: 'Black' | 'Brown';
  priceInr: number;
  regularPriceInr: number;
  inStock: boolean;
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface ProductAnatomyLayer {
  layer: string;
  description: string;
}

export interface ProductDescriptionSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface ProductImage {
  id: number;
  src: string;
  alt: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Product {
  id: number;
  key: ProductId;
  slug: string;
  permalinkPath: string;
  name: string;
  homeCardName: string;
  seoTitle: string;
  metaDescription: string;
  priceInr: number;
  regularPriceInr: number;
  onSale: boolean;
  averageRating: number;
  reviewCount: number;
  category: { id: number; name: string; slug: string };
  tags: string[];
  shortDescription: string;
  anatomyTitle: string;
  anatomyIntro: string;
  anatomyLayers: ProductAnatomyLayer[];
  specifications: ProductSpecRow[];
  descriptionSections: ProductDescriptionSection[];
  whatYouGet: string[];
  howToOrder: string[];
  faqs: FaqItem[];
  images: ProductImage[];
  studioCutoutUrl: string;
  sizes: UkFootSize[];
  colours?: ('Black' | 'Brown')[];
  variations: ProductVariation[];
}

export interface SizeGuideRow {
  ourSize: string;
  ukLabel: UkFootSize;
  footLengthCm: number;
  euSize: string;
}

export interface ComparisonRow {
  condition: string;
  eva: string;
  mcr: string;
  bestChoice: 'MCR' | 'EVA' | 'Depends';
  recommendedProduct?: ProductId;
}

export interface ConditionPageData {
  slug: string;
  path: string;
  navLabel: string;
  seoTitle: string;
  metaDescription: string;
  heroLabel: string;
  headline: string;
  overview: string;
  causes?: { title: string; body: string }[];
  archCollapseNote?: { title: string; body: string };
  symptoms: string[];
  painPoints?: string[];
  faqs: FaqItem[];
  imageUrl: string;
  secondaryImages?: string[];
  recommendedMaterial: 'EVA' | 'MCR' | 'EVA / MCR';
}

export interface ReviewItem {
  id: number;
  productId?: number;
  title: string;
  author: string;
  dateFormatted: string;
  rating: 1 | 2 | 3 | 4 | 5;
  body: string;
  reviewOfLabel?: string;
  verified?: boolean;
}

export interface TestimonialItem {
  id: string;
  author: string;
  initials: string;
  conditionTag: string;
  title: string;
  rating: 5;
  quote: string;
  timeAgoOrDate: string;
  avatarUrl?: string;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
}

export interface BlogPost {
  id: number;
  slug: string;
  path: string;
  date: string;
  formattedDate: string;
  title: string;
  excerpt: string;
  categories: string[];
  categoryIds: number[];
  featuredImageUrl: string;
  featuredImageAlt: string;
  readingTimeMinutes: number;
  contentHtml: string;
}

export interface LegalSection {
  number: string;
  heading: string;
  intro?: string;
  bullets?: string[];
  paragraphs?: string[];
}

export interface LegalDocument {
  slug: 'privacy-policy' | 'terms-and-conditions';
  title: string;
  seoTitle: string;
  metaDescription: string;
  intro: string;
  sections: LegalSection[];
}

export interface CartItem {
  productKey: ProductId;
  productId: number;
  variationId: number;
  name: string;
  slug: string;
  footSize: UkFootSize;
  colour?: 'Black' | 'Brown';
  priceInr: number;
  regularPriceInr: number;
  quantity: number;
  imageUrl: string;
}

export interface VideoReelAsset {
  id: 'hero-reel' | 'eva-flex' | 'mcr-cushion' | 'workshop-craft';
  mp4Url: string;
  webmUrl: string;
  posterUrl: string;
  width: 1280;
  height: 720;
  ariaLabel: string;
}

export interface FrameSequenceAsset {
  id: 'arch-explode' | 'pressure-stride';
  frameBaseUrl: string;
  framePattern: string;
  startIndex: 1;
  frameCount: 60;
  extension: 'webp';
  posterUrl: string;
  width: 1280;
  height: 720;
  title: string;
}

export interface MediaManifest {
  logoUrl: string;
  sizeGuideImageUrl: string;
  heroArtUrl: string;
  cutouts: Record<ProductId, string>;
  reels: Record<VideoReelAsset['id'], VideoReelAsset>;
  sequences: Record<FrameSequenceAsset['id'], FrameSequenceAsset>;
}

export interface ProblemCard {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  imageUrl: string;
}

export interface SoleMateCard {
  id: ProductId;
  title: string;
  subtitle: string;
  bullets: string[];
  imageUrl: string;
  shopHref: string;
  readMoreHref: string;
}

export interface HowItWorksStep {
  step: number;
  title: string;
  description: string;
}

export interface MedicalConditionCard {
  slug: string;
  title: string;
  description: string;
  highlightTag: string;
  href: string;
  imageUrl: string;
}

export interface WhyNeedUsCard {
  id: string;
  title: string;
  description: string;
}

export interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export interface FooterLink {
  label: string;
  href: string;
  group: 'quick' | 'conditions' | 'legal';
}

export interface BrandInfo {
  brandName: string;
  legalOwner: string;
  logoUrl: string;
  logoFullUrl: string;
  logoAlt: string;
  footerBlurb: string;
  copyright: string;
  address: string;
  mapsEmbedUrl: string;
  email: string;
  phoneDisplay: string;
  whatsappHref: string;
  whatsappNumber: string;
  socials: {
    facebook: string;
    instagram: string;
    youtube: string;
  };
}

export interface AboutContent {
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
  badges: { label: string; iconUrl: string }[];
  understandingPain: {
    heading: string;
    paragraphs: string[];
    imageUrl: string;
  };
  mission: {
    heading: string;
    paragraphs: string[];
    imageUrl: string;
  };
  counters: { label: string; value: number; suffix: string }[];
  valueCards: { title: string; description: string; iconUrl: string }[];
  commitment: {
    heading: string;
    paragraphs: string[];
    ctaLabel: string;
    ctaHref: string;
    imageUrl: string;
  };
  threeLayerTech: {
    heading: string;
    intro: string;
    layers: { title: string; subtitle: string; description: string }[];
  };
  insoleAcrostic: {
    heading: string;
    intro: string;
    items: { letter: string; title: string; description: string }[];
  };
  newsletter: {
    heading: string;
    subtext: string;
    buttonLabel: string;
    successMessage: string;
    errorMessage: string;
  };
}

export interface ContactContent {
  heading: string;
  lead: string;
  slaText: string;
  addressLabel: string;
  address: string;
  emailLabel: string;
  email: string;
  phoneLabel: string;
  phone: string;
  mapsEmbedUrl: string;
  formTitle: string;
  submitLabel: string;
  successMessage: string;
}

export interface PageMetadata {
  path: string;
  title: string;
  description: string;
}
