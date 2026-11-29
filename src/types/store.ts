export type AdminRole = 'super_admin' | 'manager' | 'editor';

export type OrderStatus =
  | 'new'
  | 'contacted'
  | 'preparing'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface ProductWeightOption {
  label: string;
  price: number;
  originalPrice?: number | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
  createdAt: string;
}

export interface Product {
  id: number;
  categoryId: number;
  categoryName?: string;
  categorySlug?: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number | null;
  discountPercent: number;
  weight: string;
  weights: ProductWeightOption[];
  beanType: string;
  roastLevel: string;
  roastingNotes: string;
  imageUrl: string;
  gallery: string[];
  stockQty: number;
  isAvailable: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface OrderItem {
  productId: number;
  productName: string;
  imageUrl: string;
  weightLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  area: string;
  addressDetails: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  couponCode: string | null;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: number;
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  expiresAt: string | null;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
}

export interface PromoBanner {
  id: number;
  title: string;
  subtitle: string;
  discountBadge: string;
  imageUrl: string;
  linkCategoryId: number | null;
  isActive: boolean;
  sortOrder: number;
}

export interface WhyChooseItem {
  title: string;
  description: string;
  metric: string;
}

export interface RoastingStage {
  step: string;
  title: string;
  temperature: string;
  description: string;
}

export interface TestimonialItem {
  name: string;
  role: string;
  city: string;
  quote: string;
  productBought: string;
}

export interface SiteContent {
  logoUrl: string;
  heroImageUrl: string;
  heroBrandLabel: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  bestsellersTitle: string;
  bestsellersSubtitle: string;
  featuredTitle: string;
  featuredSubtitle: string;
  categoriesTitle: string;
  categoriesSubtitle: string;
  offersTitle: string;
  offersSubtitle: string;
  whyChooseTitle: string;
  whyChooseSubtitle: string;
  whyChooseItems: WhyChooseItem[];
  roastingTitle: string;
  roastingSubtitle: string;
  roastingImageUrl: string;
  roastingStages: RoastingStage[];
  testimonialsTitle: string;
  testimonialsSubtitle: string;
  testimonials: TestimonialItem[];
  aboutTitle: string;
  aboutLead: string;
  aboutBody: string;
  aboutPillars: { title: string; body: string }[];
  showBestsellers: boolean;
  showFeatured: boolean;
  showCategories: boolean;
  showOffers: boolean;
  showWhyChoose: boolean;
  showRoastingStages: boolean;
  showTestimonials: boolean;
}

export interface RoasterySettings {
  brandName: string;
  brandEn: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  workingHours: string;
  shippingCost: number;
  freeShippingThreshold: number;
  minOrderAmount: number;
  mapEmbedUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  productsPerRow: number;
  showOutOfStock: boolean;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
}

export interface CustomerUser {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  governorate: string;
  area: string;
  addressDetails: string;
  createdAt: string;
}

export interface StorefrontPayload {
  settings: RoasterySettings;
  content: SiteContent;
  categories: Category[];
  products: Product[];
  banners: PromoBanner[];
}

export interface DashboardStats {
  totalOrders: number;
  totalSales: number;
  newOrders: number;
  preparingOrders: number;
  completedOrders: number;
  productCount: number;
  categoryCount: number;
  latestOrders: Order[];
  salesByDay: { date: string; total: number; count: number }[];
  statusBreakdown: { status: OrderStatus; count: number }[];
}
