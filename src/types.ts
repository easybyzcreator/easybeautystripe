export interface Category {
  id: string;
  title: string;
  order: number;
  department?: 'hair' | 'makeup' | 'nails';
}

export type PriceType = 'fixed' | 'starting' | 'consult';

export interface Side {
  id: string;
  name: string;
  price: number;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  priceType?: PriceType;
  duration?: number; // In minutes
  gender?: 'feminino' | 'masculino' | 'ambos';
  department?: 'hair' | 'makeup' | 'nails';
  image: string; // Base64
  categoryId?: string;
  isMeal?: boolean;
  ingredients?: string; // Comma separated
  allowedSides?: string[]; // IDs of sides
  isActive?: boolean;
  variations?: {
    name: string;
    price: number;
    duration: number;
  }[];
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  variation?: {
    name: string;
    price: number;
    duration: number;
  };
  mealOptions?: {
    removals: string[];
    sides: Side[];
  };
  department?: 'hair' | 'makeup' | 'nails';
  appointmentDate?: string;
  appointmentTime?: string;
}

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  instagram?: string;
  address: string;
  street?: string;
  number?: string;
  zipCode?: string;
  city?: string;
  pickupDate?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  status?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  tip?: number;
  discount?: number;
  giftCard?: number;
  gapStart?: string; // For manual gap opening
  gapEnd?: string;   // For manual gap opening
  voucher?: number;
  paymentMethod?: string;
  birthday: string;
  observation: string;
  email: string;
  department?: 'hair' | 'makeup' | 'nails';
  items: {
    productId?: string;
    title: string;
    quantity: number;
    price: number;
    priceType?: PriceType;
    duration?: number;
    mealOptions?: {
      removals: string[];
      sides: Side[];
    };
    appointmentDate?: string;
    appointmentTime?: string;
    department?: 'hair' | 'makeup' | 'nails';
  }[];
  total: number;
  createdAt: any;
  orderLanguage?: string;
}

export interface Holiday {
  date: string;
  departments: ('hair' | 'makeup' | 'nails' | 'all')[];
}

export interface Settings {
  logo: string;
  primaryColor: string;
  whatsappNumber: string;
  whatsappCountryCode?: string;
  slug: string;
  brandName: string;
  adminPassword?: string;
  slogan?: string;
  welcomeSlogan?: string;
  hairSlogan?: string;
  makeupSlogan?: string;
  nailsSlogan?: string;
  whatsappClosingMessage?: string;
  whatsappPostAtendimentoMessage?: string;
  backgroundImage?: string;
  glassColor?: string;
  textColor?: string;
  language?: 'pt' | 'en';
  currency?: 'BRL' | 'USD';
  checkoutTitle?: string;
  infoBlock1Title?: string;
  infoBlock1Text?: string;
  infoBlock2Title?: string;
  infoBlock2Text?: string;
  zelleQR?: string;
  venmoQR?: string;
  paypalQR?: string;
  debitCardQR?: string;
  creditCardQR?: string;
  pixQR?: string;
  holidays?: (string | Holiday)[];
  showHair?: boolean;
  showMakeup?: boolean;
  showNails?: boolean;
  hairIcon?: string;
  makeupIcon?: string;
  nailsIcon?: string;
  hairLabel?: string;
  makeupLabel?: string;
  nailsLabel?: string;
  hairPassword?: string;
  makeupPassword?: string;
  nailsPassword?: string;
  businessDescription?: string;
  seoAnalysis?: string;
  seoHistory?: {
    id: string;
    date: string;
    businessDescription: string;
    analysis: string;
  }[];
  reminderTemplateToday?: string;
  reminderTemplate48h?: string;
  departmentIcons?: {
    hair: string;
    makeup: string;
    nails: string;
  };
  workingHours?: WorkingHours;
  hairWorkingHours?: WorkingHours;
  makeupWorkingHours?: WorkingHours;
  nailsWorkingHours?: WorkingHours;
}

export interface DaySchedule {
  isOpen: boolean;
  start: string; // "09:00"
  end: string;   // "18:00"
}

export interface WorkingHours {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

export interface CustomerRecord {
  id: string; // Usually phone or email
  name: string;
  phone: string;
  email?: string;
  formulas: {
    date: any;
    text: string;
    photos?: string[];
  }[];
}
