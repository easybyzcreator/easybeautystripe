import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { Product, Order, Settings, Category, CartItem, Side, Holiday } from '../types';
import { Plus, Minus, ShoppingBag, X, ArrowLeft, Scissors, Palette, Sparkles, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { DEFAULT_LOGO } from '../constants';
import { toast } from 'sonner';

const translations = {
  pt: {
    cartTitle: 'Seu Agendamento',
    emptyCart: 'Sua lista está vazia',
    total: 'Total',
    next: 'Próximo: Seus Dados',
    back: 'Voltar',
    finish: 'Finalizar Agendamento',
    fullName: 'Nome Completo',
    phone: 'WhatsApp',
    instagram: 'Instagram',
    email: 'E-mail',
    birthday: 'Aniversário (Dia/Mês)',
    birthdayPlaceholder: 'DD/MM',
    street: 'Rua/Avenida',
    number: 'Nº/Apto',
    zipCode: 'CEP',
    city: 'Cidade',
    observation: 'Observação',
    orderDetails: 'Detalhes do Agendamento',
    consultPrice: 'A consultar',
    startingAt: 'A partir de',
    consultMessage: 'Obs: Este pedido contém itens com valor "A consultar". O valor final será confirmado após a avaliação.',
    customCakeTitle: 'Personalizar Serviço',
    chooseSides: 'Escolha os Extras',
    excludeIngredients: 'Remover Itens',
    limitReached: 'Limite atingido',
    addToCart: 'Adicionar',
    whatsappOrder: 'Agendamento',
    whatsappData: 'Dados da Cliente',
    whatsappItems: 'Serviços Escolhidos',
    whatsappTotal: 'Total',
    whatsappDate: 'Data',
    whatsappAt: 'às',
    pickupDate: 'Data da Sessão',
    pickupDatePlaceholder: 'DD/MM/AAAA',
    appointmentTime: 'Horário',
    totalDuration: 'Duração Total',
    upsellTitle: 'Deseja adicionar outro serviço?',
    upsellText: 'Aproveite para agendar também outros procedimentos e completar sua experiência da beleza!',
    upsellSkip: 'Seguir apenas com os escolhidos',
    viewDetails: 'Ver detalhes'
  },
  en: {
    cartTitle: 'Your Appointment',
    emptyCart: 'Your list is empty',
    total: 'Total',
    next: 'Next: Your Details',
    back: 'Back',
    finish: 'Finish Appointment',
    fullName: 'Full Name',
    phone: 'WhatsApp',
    instagram: 'Instagram',
    email: 'E-mail',
    birthday: 'Birthday (Month/Day)',
    birthdayPlaceholder: 'MM/DD',
    street: 'Street/Avenue',
    number: 'No./Apt',
    zipCode: 'Zip Code',
    city: 'City',
    observation: 'Observation',
    orderDetails: 'Appointment Details',
    consultPrice: 'On request',
    startingAt: 'Starting at',
    consultMessage: 'Note: This order contains items with "Price on request". The final value will be confirmed after evaluation.',
    customCakeTitle: 'Customize Service',
    chooseSides: 'Choose Extras',
    excludeIngredients: 'Remove Items',
    limitReached: 'Limit reached',
    addToCart: 'Add',
    whatsappOrder: 'Appointment',
    whatsappData: 'Customer Data',
    whatsappItems: 'Selected Services',
    whatsappTotal: 'Total',
    whatsappDate: 'Date',
    whatsappAt: 'at',
    pickupDate: 'Session Date',
    pickupDatePlaceholder: 'MM/DD/YYYY',
    appointmentTime: 'Time',
    totalDuration: 'Total Duration',
    upsellTitle: 'Want to add another service?',
    upsellText: 'Take the opportunity to also schedule other procedures and complete your beauty experience!',
    upsellSkip: 'Continue with selected only',
    viewDetails: 'View details'
  },
  es: {
    cartTitle: 'Tu Cita',
    emptyCart: 'Tu lista está vacía',
    total: 'Total',
    next: 'Siguiente: Tus Datos',
    back: 'Volver',
    finish: 'Finalizar Cita',
    fullName: 'Nombre Completo',
    phone: 'WhatsApp',
    instagram: 'Instagram',
    email: 'Correo electrónico',
    birthday: 'Cumpleaños (Día/Mes)',
    birthdayPlaceholder: 'DD/MM',
    street: 'Calle/Avenida',
    number: 'Nº/Apto',
    zipCode: 'Código Postal',
    city: 'Ciudad',
    observation: 'Observación',
    orderDetails: 'Detalles de la Cita',
    consultPrice: 'A consultar',
    startingAt: 'A partir de',
    customCakeTitle: 'Personalizar Servicio',
    chooseSides: 'Elegir Extras',
    excludeIngredients: 'Eliminar Artículos',
    limitReached: 'Límite alcanzado',
    addToCart: 'Añadir',
    whatsappOrder: 'Cita',
    whatsappData: 'Datos de la Cliente',
    whatsappItems: 'Servicios Seleccionados',
    whatsappTotal: 'Total',
    whatsappDate: 'Fecha',
    whatsappAt: 'a las',
    pickupDate: 'Fecha de la Sesión',
    pickupDatePlaceholder: 'DD/MM/AAAA',
    appointmentTime: 'Hora',
    totalDuration: 'Duración Total',
    consultMessage: 'Hay artículos con valores a consultar. Espere confirmación.',
    upsellTitle: '¿Deseas añadir otro servicio?',
    upsellText: '¡Aprovecha para agendar também outros procedimientos y completar tu experiencia de belleza!',
    upsellSkip: 'Seguir solo con los elegidos',
    viewDetails: 'Ver detalles'
  }
};

export default function Menu({ settings }: { settings: Settings }) {
  const [currentLang, setCurrentLang] = useState<'pt' | 'en' | 'es'>(settings.language || 'pt');
  const t = translations[currentLang];
  const currencySymbol = settings.currency === 'USD' ? '$' : 'R$';
  const currencyLocale = settings.currency === 'USD' ? 'en-US' : 'pt-BR';
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [sides, setSides] = useState<Side[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [selectedProductForDetails, setSelectedProductForDetails] = useState<Product | null>(null);
  const [selectedProductForCustom, setSelectedProductForCustom] = useState<Product | null>(null);
  const [mealSelections, setMealSelections] = useState<{
    removals: string[];
    sides: Side[];
  }>({
    removals: [],
    sides: []
  });
  const [checkoutStep, setCheckoutStep] = useState<'summary' | 'schedule' | 'upsell' | 'form'>('summary');
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<'hair' | 'makeup' | 'nails' | null>(null);
  const [selectedPaymentPrice, setSelectedPaymentPrice] = useState('0.00');

  const [showWelcome, setShowWelcome] = useState(true);
  const [formData, setFormData] = useState(() => {
    const saved = localStorage.getItem('easyBeauty_customerData');
    const initial = {
      nome: '',
      telefone: '',
      instagram: '',
      endereco: '',
      street: '',
      number: '',
      zipCode: '',
      city: '',
      aniversario: '',
      observacao: '',
      email: '',
      appointmentDate: '',
      appointmentTime: ''
    };
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...initial, ...parsed, appointmentDate: '', appointmentTime: '' };
      } catch (e) {
        return initial;
      }
    }
    return initial;
  });

  useEffect(() => {
    const { nome, telefone, instagram, email, aniversario } = formData;
    localStorage.setItem('easyBeauty_customerData', JSON.stringify({ nome, telefone, instagram, email, aniversario }));
  }, [formData.nome, formData.telefone, formData.instagram, formData.email, formData.aniversario]);

  const [existingCustomers, setExistingCustomers] = useState<any[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerResults, setShowCustomerResults] = useState(false);

  useEffect(() => {
    setLoading(true);
    
    const unsubProducts = onSnapshot(query(collection(db, 'produtos'), orderBy('title')), (snapshot) => {
      const fetchedProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(fetchedProducts);
      setLoading(false);
    }, (error) => {
      console.error('Menu: Erro ao carregar produtos:', error);
      setLoading(false);
    });

    const unsubCategories = onSnapshot(query(collection(db, 'categorias'), orderBy('order', 'asc')), (snapshot) => {
      const fetchedCategories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
      setCategories(fetchedCategories);
    }, (error) => {
      console.error('Menu: Erro ao carregar categorias:', error);
    });

    const unsubSides = onSnapshot(collection(db, 'acompanhamentos'), (snapshot) => {
      const fetchedSides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Side));
      setSides(fetchedSides);
    });

    const unsubOrders = onSnapshot(query(collection(db, 'pedidos'), orderBy('createdAt', 'desc')), (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setAllOrders(fetchedOrders);
      
      const customerMap = new Map();
      fetchedOrders.forEach(data => {
        const key = data.phone || data.email || data.customerName;
        if (!customerMap.has(key)) {
          customerMap.set(key, {
            nome: data.customerName,
            telefone: data.phone,
            instagram: data.instagram || '',
            email: data.email || '',
            aniversario: data.birthday || '',
            street: data.street || '',
            number: data.number || '',
            city: data.city || '',
            zipCode: data.zipCode || ''
          });
        }
      });
      setExistingCustomers(Array.from(customerMap.values()));
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubSides();
      unsubOrders();
    };
  }, []);

  const addToCart = (product: Product) => {
    if (product.variations && product.variations.length > 0) {
      setSelectedProductForCustom(product);
      setVariationSelection(null);
      setIsCustomModalOpen(true);
      return;
    }
    if (product.isMeal) {
      setSelectedProductForCustom(product);
      setMealSelections({
        removals: [],
        sides: []
      });
      setIsCustomModalOpen(true);
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id && !item.mealOptions && !item.variation);
      if (existing) {
        return prev.map(item => item === existing ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { id: Math.random().toString(36).substr(2, 9), productId: product.id, quantity: 1, department: product.department }];
    });

    if (formData.appointmentDate) {
      setCheckoutStep('schedule');
      setIsModalOpen(true);
    }
  };

  const [variationSelection, setVariationSelection] = useState<{name: string, price: number, duration: number} | null>(null);

  const addMealToCart = () => {
    if (!selectedProductForCustom) return;
    
    setCart(prev => [
      ...prev, 
      { 
        id: Math.random().toString(36).substr(2, 9), 
        productId: selectedProductForCustom.id, 
        quantity: 1,
        variation: variationSelection || undefined,
        mealOptions: selectedProductForCustom.isMeal ? { ...mealSelections } : undefined,
        department: selectedProductForCustom.department
      }
    ]);
    setIsCustomModalOpen(false);
    setSelectedProductForCustom(null);
    setVariationSelection(null);

    if (formData.appointmentDate) {
      setCheckoutStep('schedule');
      setIsModalOpen(true);
    }
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === cartItemId);
      if (existing && existing.quantity > 1) {
        return prev.map(item => item.id === cartItemId ? { ...item, quantity: item.quantity - 1 } : item);
      }
      return prev.filter(item => item.id !== cartItemId);
    });
  };

  const cartItemsCount = cart.reduce((total, item) => total + item.quantity, 0);
    const cartTotal = cart.reduce((total, item) => {
      const product = products.find(p => p.id === item.productId);
      const basePrice = (product?.price && product.price > 0) ? product.price : (product?.oldPrice || 0);
      let itemPrice = basePrice + (item.variation?.price || 0);
      if (item.mealOptions?.sides) {
        itemPrice += item.mealOptions.sides.reduce((sum, s) => sum + s.price, 0);
      }
      return total + itemPrice * item.quantity;
    }, 0);
  
    const cartTotalDuration = cart.reduce((total, item) => {
      const product = products.find(p => p.id === item.productId);
      const baseDuration = product?.duration || 0;
      const variationDuration = item.variation?.duration || 0;
      return total + (baseDuration + variationDuration) * item.quantity;
    }, 0);

  const stateRef = useRef({ formData: {} as any, cart: [] as CartItem[], settings: {} as Settings, t: {} as any, currencySymbol: '', cartTotal: 0, cartTotalDuration: 0, products: [] as Product[], currentLang: 'en' });
  
  useEffect(() => {
    stateRef.current = { 
      formData, 
      cart, 
      settings, 
      t, 
      currencySymbol, 
      cartTotal, 
      cartTotalDuration, 
      products, 
      currentLang 
    };
  }, [formData, cart, settings, t, currencySymbol, cartTotal, cartTotalDuration, products, currentLang]);

  useEffect(() => {
    setSelectedPaymentPrice(cartTotal.toFixed(2));
  }, [cartTotal]);

  useEffect(() => {
    const handleOrderCompleted = (order: any) => {
      console.log('Snipcart order completed:', order);
      finalizeOrderInternal();
    };

    const initSnipcart = () => {
      if ((window as any).Snipcart) {
        (window as any).Snipcart.events.on('order.completed', handleOrderCompleted);
      }
    };

    if ((window as any).Snipcart) {
      initSnipcart();
    } else {
      document.addEventListener('snipcart.ready', initSnipcart);
    }

    return () => {
      document.removeEventListener('snipcart.ready', initSnipcart);
    };
  }, []);

  const handleFinalizar = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    finalizeOrderInternal();
  };

  const finalizeOrderInternal = async () => {
    const { formData, cart, settings, t, currencySymbol, cartTotal, cartTotalDuration, products, currentLang } = stateRef.current;
    
    const hasConsultItems = cart.some(item => products.find(p => p.id === item.productId)?.priceType === 'consult');
    
    const orderItems = cart.map(item => {
      const product = products.find(p => p.id === item.productId)!;
      const basePrice = (product.price && product.price > 0) ? product.price : (product.oldPrice || 0);
      let itemPrice = basePrice + (item.variation?.price || 0);
      if (item.mealOptions?.sides) {
        itemPrice += item.mealOptions.sides.reduce((sum, s) => sum + s.price, 0);
      }
      return {
        title: item.variation ? `${product.title} (${item.variation.name})` : product.title,
        quantity: item.quantity,
        price: itemPrice,
        priceType: product.priceType || 'fixed',
        duration: (product.duration || 0) + (item.variation?.duration || 0),
        variation: item.variation || null,
        mealOptions: item.mealOptions || null,
        department: product.department,
        appointmentDate: item.appointmentDate || formData.appointmentDate,
        appointmentTime: item.appointmentTime || formData.appointmentTime
      };
    });

    const orderData: Omit<Order, 'id'> = {
      customerName: formData.nome,
      phone: formData.telefone,
      address: `${formData.street}, ${formData.number || 'S/N'} - ${formData.city} (${formData.zipCode})`,
      street: formData.street,
      number: formData.number || '',
      zipCode: formData.zipCode,
      city: formData.city,
      birthday: formData.aniversario || '',
      observation: formData.observacao || '',
      email: formData.email || '',
      appointmentDate: formData.appointmentDate,
      appointmentTime: formData.appointmentTime,
      instagram: formData.instagram,
      status: 'pending',
      items: orderItems,
      total: cartTotal,
      createdAt: serverTimestamp(),
      orderLanguage: currentLang
    };

    try {
      await addDoc(collection(db, 'pedidos'), orderData);
      
      const now = new Date();
      const timeLocale = currentLang === 'en' ? 'en-US' : 'pt-BR';
      const timeStr = now.toLocaleTimeString(timeLocale, { hour: '2-digit', minute: '2-digit' });
      const dateStr = now.toLocaleDateString(timeLocale);

      let message = `*${t.whatsappOrder} - ${settings.brandName || settings.slug}*\n`;
      message += `*${t.whatsappDate}:* ${dateStr} ${t.whatsappAt} ${timeStr}\n\n`;
      
      message += `*--- ${t.whatsappData} ---*\n`;
      message += `*${t.fullName}:* ${formData.nome}\n`;
      message += `*${t.phone}:* ${formData.telefone}\n`;
      if (formData.instagram) message += `*Instagram:* @${formData.instagram}\n`;
      message += `*${t.email}:* ${formData.email}\n`;
      message += `*${t.birthday}:* ${formData.aniversario}\n`;
      
      const uniqueSchedule = Array.from(new Set(orderItems.map(i => `${i.appointmentDate} ${i.appointmentTime}`)));
      if (uniqueSchedule.length === 1) {
        message += `*${t.pickupDate}:* ${formData.appointmentDate}\n`;
        message += `*${t.appointmentTime}:* ${formData.appointmentTime}\n`;
      } else {
        message += `*${t.pickupDate}:* ${currentLang === 'en' ? 'Multiple (see items below)' : 'Vários (ver itens abaixo)'}\n`;
      }
      
      message += `*${t.observation}:* ${formData.observacao || '-'}\n\n`;

      message += `*--- ${t.whatsappItems} ---*\n`;
      orderItems.forEach(item => {
        const durationStr = item.duration ? ` (${formatDuration(item.duration)})` : '';
        const timeInfo = uniqueSchedule.length > 1 ? ` [${item.appointmentTime}]` : '';
        if (item.priceType === 'consult') {
          message += `• ${item.quantity}x ${item.title}${durationStr}${timeInfo} - ${currentLang === 'en' ? '(Price on Request)' : '(Valor a Consultar)'}\n`;
        } else {
          const prefix = item.priceType === 'starting' ? (currentLang === 'en' ? 'Starting at ' : 'A partir de ') : '';
          message += `• ${item.quantity}x ${item.title}${durationStr}${timeInfo} - ${prefix}${currencySymbol} ${(item.price * item.quantity).toFixed(2)}\n`;
        }
        if (item.mealOptions) {
          if (item.mealOptions.removals.length > 0) {
            message += `  (${currentLang === 'en' ? 'Remove' : 'Remover'}: ${item.mealOptions.removals.join(', ')})\n`;
          }
          if (item.mealOptions.sides.length > 0) {
            message += `  (${currentLang === 'en' ? 'Extras' : 'Acompanhamentos'}: ${item.mealOptions.sides.map(s => s.name).join(', ')})\n`;
          }
        }
      });

      message += `\n*${t.whatsappTotal}:* ${currencySymbol} ${cartTotal.toFixed(2)}${hasConsultItems ? (currentLang === 'en' ? ' + (Price on Request)' : ' + (Valores a Consultar)') : ''}\n`;
      
      const sessionTimes = orderItems.map(item => {
        const start = new Date(`${item.appointmentDate}T${item.appointmentTime}:00`);
        const end = new Date(start.getTime() + (item.duration || 0) * 60000);
        return { start, end };
      });
      
      if (sessionTimes.length > 0) {
        const earliestStart = new Date(Math.min(...sessionTimes.map(s => s.start.getTime())));
        const latestEnd = new Date(Math.max(...sessionTimes.map(s => s.end.getTime())));
        const startStr = earliestStart.toLocaleTimeString(timeLocale, { hour: '2-digit', minute: '2-digit' });
        const endStr = latestEnd.toLocaleTimeString(timeLocale, { hour: '2-digit', minute: '2-digit' });
        message += `*${currentLang === 'en' ? 'Session Time' : 'Horário da Sessão'}:* ${startStr} ${t.whatsappAt} ${endStr}\n`;
      }

      if (cartTotalDuration > 0) {
        message += `*${t.totalDuration}:* ${formatDuration(cartTotalDuration)}\n`;
      }
      
      if (hasConsultItems) {
        message += `\n⚠️ *${t.consultMessage}*\n`;
      }
      
      message += `\n${settings.whatsappClosingMessage || (currentLang === 'en' ? 'Thank you for your order, we will contact you shortly for confirmation!' : 'Obrigada pelo pedido, aguarde que entraremos em contato para confirmação!')}`;

      const encodedMessage = encodeURIComponent(message);
      const countryCode = settings.whatsappCountryCode?.replace(/\D/g, '') || '1';
      let whatsappNumber = settings.whatsappNumber?.replace(/\D/g, '') || '';
      
      if (whatsappNumber.startsWith(countryCode)) {
        whatsappNumber = whatsappNumber.slice(countryCode.length);
      }
      
      if (!whatsappNumber) {
        alert('Error: WhatsApp number not properly configured in the admin panel.');
        return;
      }

      const whatsappUrl = `https://wa.me/${countryCode}${whatsappNumber}?text=${encodedMessage}`;
      
      setCart([]);
      setIsModalOpen(false);
      setFormData({ 
        nome: '', 
        telefone: '', 
        endereco: '', 
        street: '',
        number: '',
        zipCode: '',
        city: '',
        aniversario: '', 
        observacao: '', 
        email: '',
        instagram: ''
      });

      try {
        const win = window.open(whatsappUrl, '_blank');
        if (!win || win.closed || typeof win.closed === 'undefined') {
          window.location.href = whatsappUrl;
        }
      } catch (e) {
        window.location.href = whatsappUrl;
      }
    } catch (error) {
      console.error("Error saving order:", error);
      alert('Error finalizing appointment. Please try again.');
    }
  };

  const formatDuration = (minutes: number) => {
    if (!minutes) return '';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0 && m > 0) return `${h}h ${m}min`;
    if (h > 0) return `${h}h`;
    return `${m}min`;
  };

  if (loading) return null;

  return (
    <div className="flex-grow flex flex-col items-center p-4 w-full overflow-x-hidden">
      <AnimatePresence mode="wait">
        {showWelcome ? (
          <motion.div
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-grow flex flex-col items-center justify-center pt-24 pb-12 p-4 text-center w-full max-w-4xl mx-auto"
          >
            <div className="w-32 h-32 sm:w-44 sm:h-44 rounded-full bg-white p-1 shadow-xl mb-4 overflow-hidden flex items-center justify-center">
              <img src={settings.logo || DEFAULT_LOGO} alt="Logo" className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-bold mb-1 whitespace-pre-wrap" style={{ color: settings.primaryColor }}>
              {settings.brandName || 'Easy Waxing'}
            </h2>
            <p className="text-xs sm:text-sm font-medium mb-16 max-w-[280px] sm:max-w-xs opacity-70" style={{ color: settings.textColor }}>
              {settings.welcomeSlogan || 'Bem-vindo ao seu momento de cuidado. Escolha como deseja começar:'}
            </p>

            <div className={cn(
              "grid gap-3 sm:gap-8 w-full max-w-3xl px-1 sm:px-4",
              [settings.showMakeup !== false, settings.showHair !== false, settings.showNails !== false].filter(Boolean).length === 1 ? "grid-cols-1 max-w-[200px]" : 
              [settings.showMakeup !== false, settings.showHair !== false, settings.showNails !== false].filter(Boolean).length === 2 ? "grid-cols-2 max-w-lg" : 
              "grid-cols-3"
            )}>
              {[
                { id: 'makeup', label: settings.makeupLabel || 'MAQUIAGEM', icon: settings.makeupIcon || settings.logo || "https://i.ibb.co/Qg2PjTC/make.png", show: settings.showMakeup !== false },
                { id: 'hair', label: settings.hairLabel || 'CABELO', icon: settings.hairIcon || settings.logo || "https://i.ibb.co/C3yNR5zM/black-hair.png", show: settings.showHair !== false },
                { id: 'nails', label: settings.nailsLabel || 'UNHAS', icon: settings.nailsIcon || settings.logo || "https://i.ibb.co/Xx8KrB9k/unhas.png", show: settings.showNails !== false }
              ].filter(d => d.show).map((dept) => (
                <button 
                  key={dept.id}
                  onClick={() => { setSelectedDepartment(dept.id as any); setShowWelcome(false); }}
                  className="flex flex-col items-center gap-2 group outline-none"
                >
                  <div className="w-full aspect-[4/5] rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border-2 sm:border-4 border-white/50 bg-white/10 backdrop-blur-md transition-all group-hover:scale-105 group-active:scale-95">
                    <img src={dept.icon} alt={dept.label} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <span className="text-[10px] sm:text-sm font-serif font-bold tracking-widest opacity-80 group-hover:opacity-100 uppercase" style={{ color: settings.textColor }}>
                    {dept.label}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full flex flex-col items-center pb-32"
          >
            {/* Botão Back Discreto */}
            <div className="w-full max-w-2xl px-4 flex justify-start -mb-8 z-10">
              <button 
                onClick={() => { setShowWelcome(true); setSelectedDepartment(undefined); }}
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest opacity-40 hover:opacity-100 transition-all text-black"
              >
                <ArrowLeft size={14} /> Back
              </button>
            </div>

            <div className="mt-8 mb-4 relative flex flex-col items-center">
              <div className="absolute top-0 right-[-100px] flex gap-2">
                {['pt', 'en'].map(lang => (
                  <button key={lang} onClick={() => setCurrentLang(lang as any)} className={cn("w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold transition-all", currentLang === lang ? "bg-black text-white border-black" : "bg-white text-black border-gray-200")}>
                    {lang.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="w-48 h-48 rounded-full bg-white p-1 shadow-2xl overflow-hidden flex items-center justify-center border-4 border-white">
                <img 
                  src={settings.logo || DEFAULT_LOGO} 
                  alt="Logo" 
                  className="w-full h-full object-cover rounded-full"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <h1 className="text-2xl font-serif font-bold mb-2 text-center tracking-tight whitespace-pre-wrap" style={{ color: settings.primaryColor }}>
              {settings.brandName || 'Easy Waxing'}
            </h1>
            <p className="font-medium mb-12 text-center whitespace-pre-wrap" style={{ color: settings.textColor || '#3f2b1b' }}>
              {selectedDepartment === 'hair' ? (settings.hairSlogan || settings.slogan) : 
               selectedDepartment === 'makeup' ? (settings.makeupSlogan || settings.slogan) : 
               selectedDepartment === 'nails' ? (settings.nailsSlogan || settings.slogan) : 
               (settings.slogan || 'Your beauty experience, just a click away.')
            }
            </p>

      <div className="w-full max-w-2xl space-y-12">
        {categories.length > 0 ? (
          categories.map((category) => {
            const categoryProducts = products.filter(p => 
              p.categoryId === category.id && 
              p.isActive !== false &&
              (!selectedDepartment || p.department === selectedDepartment)
            );
            if (categoryProducts.length === 0) return null;

            return (
              <div key={category.id} className="space-y-6">
                <div className="border-b border-white/20 pb-2">
                  <h2 className="text-2xl font-serif font-bold italic" style={{ color: settings.primaryColor }}>
                    {category.title}
                  </h2>
                </div>
                <div className="space-y-4">
                  {categoryProducts.map((product) => (
                    <motion.div 
                      key={product.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      className="glass rounded-2xl p-4 flex gap-4 items-center"
                    >
                      <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-white/50 cursor-pointer" onClick={() => setSelectedProductForDetails(product)}>
                        <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-grow text-black">
                        <div className="flex justify-between items-start cursor-pointer" onClick={() => setSelectedProductForDetails(product)}>
                          <h3 className="text-xl font-serif font-bold mb-1 text-black">{product.title}</h3>
                          {product.duration && <span className="text-[10px] opacity-40 font-bold">{formatDuration(product.duration)}</span>}
                        </div>
                        <p className="text-sm line-clamp-2 mb-2 text-black cursor-pointer" onClick={() => setSelectedProductForDetails(product)}>{product.description}</p>
                        <button onClick={() => setSelectedProductForDetails(product)} className="text-[10px] font-bold uppercase tracking-wider underline opacity-60 hover:opacity-100">{t.viewDetails}</button>
                        <div className="flex flex-col items-end">
                          {product.priceType !== 'consult' && Number(product.price) > 0 && Number(product.oldPrice) > 0 && (
                            <span className="text-xs line-through opacity-40">
                              {currencySymbol} {Number(product.oldPrice).toFixed(2)}
                            </span>
                          )}
                          <p className="text-lg font-bold" style={{ color: settings.primaryColor }}>
                            {product.priceType === 'consult' ? t.consultPrice : 
                             `${product.priceType === 'starting' ? t.startingAt + ' ' : ''}${currencySymbol} ${(Number(product.price) > 0 ? Number(product.price) : (Number(product.oldPrice) || 0)).toFixed(2)}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        {cart.filter(item => item.productId === product.id).length > 0 && (
                          <div className="flex flex-col items-center gap-2">
                            <button 
                              onClick={() => addToCart(product)}
                              className="p-2 rounded-full text-white shadow-lg"
                              style={{ backgroundColor: settings.primaryColor }}
                            >
                              <Plus size={20} />
                            </button>
                            <span className="font-bold">
                              {cart.filter(item => item.productId === product.id).reduce((sum, item) => sum + item.quantity, 0)}
                            </span>
                            <button 
                              onClick={() => {
                                const item = cart.find(i => i.productId === product.id);
                                if (item) removeFromCart(item.id);
                              }}
                              className="p-2 rounded-full bg-white shadow-md border border-gray-200"
                              style={{ color: '#000000' }}
                            >
                              <Minus size={20} style={{ color: '#000000' }} />
                            </button>
                          </div>
                        )}
                        {cart.filter(item => item.productId === product.id).length === 0 && (
                          <button 
                            onClick={() => addToCart(product)}
                            className="p-3 rounded-full text-white shadow-lg"
                            style={{ backgroundColor: settings.primaryColor }}
                          >
                            <Plus size={24} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center p-12 opacity-60 glass rounded-2xl">
            {currentLang === 'en' ? 'No products found.' : 'Nenhum produto encontrado.'}
          </div>
        )}
      </div>

      <AnimatePresence>
        {cartItemsCount > 0 && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-6 left-4 right-4 max-w-2xl mx-auto z-40"
          >
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full h-16 rounded-2xl shadow-2xl flex items-center justify-between px-6 text-white font-bold text-lg transition-transform active:scale-95"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag size={24} />
                <span>{t.cartTitle}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-white/20 px-2 py-1 rounded-lg text-sm">{cartItemsCount} {currentLang === 'pt' ? 'itens' : 'items'}</span>
                <span>{currencySymbol} {cartTotal.toFixed(2)}</span>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsModalOpen(false);
                setCheckoutStep('summary');
              }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg glass rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-white/40"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-2xl font-serif font-bold" style={{ color: '#000000' }}>
                  {checkoutStep === 'summary' ? t.cartTitle : t.finish}
                </h2>
                <button 
                  onClick={() => {
                    setIsModalOpen(false);
                    setCheckoutStep('summary');
                  }} 
                  className="p-2 hover:bg-gray-100 rounded-full"
                  style={{ color: '#000000' }}
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                {checkoutStep === 'summary' ? (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      {(() => {
                        const hasScheduledItems = cart.some(i => i.appointmentTime);
                        return cart.map((item) => {
                          const product = products.find(p => p.id === item.productId);
                          if (!product) return null;
                          return (
                            <div key={item.id} className="flex flex-col gap-2 bg-white/40 p-3 rounded-2xl border border-white/20">
                              <div className="flex items-center gap-4">
                                <img src={product.image} alt={product.title} className="w-12 h-12 rounded-lg object-cover" />
                                <div className="flex-grow">
                                  <div className="flex justify-between items-start">
                                    <h4 className="font-bold text-sm" style={{ color: '#000000' }}>{product.title}</h4>
                                    {product.duration && <span className="text-[10px] opacity-40">{formatDuration(product.duration)}</span>}
                                  </div>
                                  {item.mealOptions && (
                                    <div className="text-[10px] leading-tight" style={{ color: 'rgba(0, 0, 0, 0.6)' }}>
                                      {item.mealOptions.removals.length > 0 && `${t.excludeIngredients}: ${item.mealOptions.removals.join(', ')}`}
                                      {item.mealOptions.removals.length > 0 && item.mealOptions.sides.length > 0 && ' • '}
                                      {item.mealOptions.sides.length > 0 && `${t.chooseSides}: ${item.mealOptions.sides.map(s => s.name).join(', ')}`}
                                    </div>
                                  )}
                                  <div className="flex justify-between items-end mt-1">
                                    {hasScheduledItems ? (
                                      <span className="text-[10px] font-bold text-pink-600 uppercase tracking-wider">{item.appointmentTime || (currentLang === 'en' ? 'Pending Time' : 'Horário Pendente')}</span>
                                    ) : (
                                      <div />
                                    )}
                                    <div className="flex flex-col items-end">
                                      {product.priceType !== 'consult' && product.price > 0 && product.oldPrice && product.oldPrice > 0 && (
                                        <span className="text-[10px] line-through opacity-20">
                                          {currencySymbol} {product.oldPrice.toFixed(2)}
                                        </span>
                                      )}
                                      <p className="text-sm font-bold" style={{ color: settings.primaryColor }}>
                                        {product.priceType === 'consult' ? t.consultPrice : 
                                         `${product.priceType === 'starting' ? t.startingAt + ' ' : ''}${currencySymbol} ${(((product.price > 0 ? product.price : (product.oldPrice || 0)) + (item.mealOptions?.sides.reduce((sum, s) => sum + s.price, 0) || 0)) * item.quantity).toFixed(2)}`}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            <div className="flex items-center justify-end gap-3 mt-1">
                              <button 
                                onClick={() => removeFromCart(item.id)}
                                className="w-8 h-8 rounded-full bg-white flex items-center justify-center opacity-80 shadow-sm border border-gray-100"
                                style={{ color: '#000000' }}
                              >
                                <Minus size={16} style={{ color: '#000000' }} />
                              </button>
                              <span className="font-bold text-sm" style={{ color: '#000000' }}>{item.quantity}</span>
                              <button 
                                onClick={() => {
                                  setCart(prev => prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
                                }}
                                className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-sm"
                                style={{ backgroundColor: settings.primaryColor }}
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    })()}
                    </div>
                    
                    <div className="pt-4 border-t border-gray-200 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-lg font-bold" style={{ color: '#000000' }}>{t.total}</span>
                          {cartTotalDuration > 0 && (
                            <span className="text-xs opacity-60" style={{ color: '#000000' }}>
                              {t.totalDuration}: {formatDuration(cartTotalDuration)}
                            </span>
                          )}
                        </div>
                        <span className="text-2xl font-bold" style={{ color: settings.primaryColor }}>
                          {currencySymbol} {cartTotal.toFixed(2)}
                        </span>
                      </div>
                      {cart.some(item => products.find(p => p.id === item.productId)?.priceType === 'consult') && (
                        <div className="p-3 rounded-xl bg-yellow-50 border border-yellow-100 text-[10px] text-yellow-800 font-medium">
                          {t.consultMessage}
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={() => setCheckoutStep('schedule')}
                      className="w-full py-4 rounded-xl text-white font-bold text-lg shadow-xl"
                      style={{ backgroundColor: settings.primaryColor }}
                    >
                      {t.pickupDate}
                    </button>
                  </div>
                ) : checkoutStep === 'schedule' ? (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold block">{t.pickupDate}</label>
                        <input 
                          type="date" 
                          placeholder={t.pickupDatePlaceholder}
                          className="w-full p-4 rounded-xl border border-gray-200 outline-none focus:ring-2 text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          min={new Date().toISOString().split('T')[0]}
                          value={formData.appointmentDate}
                          onChange={e => setFormData({ ...formData, appointmentDate: e.target.value, appointmentTime: '' })}
                        />
                      </div>

                      {formData.appointmentDate && (
                        <div className="space-y-4">
                          <label className="text-sm font-bold block">{t.appointmentTime}</label>
                          <div className="grid grid-cols-3 gap-2">
                            {(() => {
                              const dateStr = formData.appointmentDate;
                              const date = new Date(dateStr + 'T00:00:00');
                              
                              // Itens que ainda não têm horário
                              const unscheduledItems = cart.filter(i => !i.appointmentTime);
                              // Itens já agendados para HOJE
                              const scheduledToday = cart.filter(i => i.appointmentTime && i.appointmentDate === dateStr);
                              
                              const unscheduledDuration = unscheduledItems.reduce((total, item) => {
                                const product = products.find(p => p.id === item.productId);
                                return total + ((product?.duration || 0) + (item.variation?.duration || 0)) * item.quantity;
                              }, 0);

                              const sessionBusyIntervals = scheduledToday.map(item => {
                                const product = products.find(p => p.id === item.productId);
                                const start = new Date(`${dateStr}T${item.appointmentTime}:00`);
                                const dur = ((product?.duration || 0) + (item.variation?.duration || 0)) * item.quantity;
                                return { start, end: new Date(start.getTime() + dur * 60000) };
                              });

                              const isHoliday = (settings.holidays || []).some((h: string | Holiday) => {
                                if (typeof h === 'string') return h === dateStr;
                                const isDateMatch = h.date === dateStr;
                                const isDeptMatch = h.departments.includes('all') || (selectedDepartment && h.departments.includes(selectedDepartment));
                                return isDateMatch && isDeptMatch;
                              });

                              if (isHoliday) {
                                return <div className="col-span-3 text-center p-4 bg-red-50 text-red-600 rounded-xl text-xs font-bold">{currentLang === 'en' ? 'CLOSED (HOLIDAY / BREAK)' : 'FECHADO (FERIADO/RECESSO)'}</div>;
                              }

                              const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
                              const scheduleKey = selectedDepartment === 'hair' ? 'hairWorkingHours' : selectedDepartment === 'makeup' ? 'makeupWorkingHours' : selectedDepartment === 'nails' ? 'nailsWorkingHours' : 'workingHours';
                              
                              let daySchedule = (settings as any)[scheduleKey]?.[dayOfWeek];

                              // Fallback para horário geral se o setor não tiver horário configurado
                              if (!daySchedule && selectedDepartment) {
                                daySchedule = (settings as any).workingHours?.[dayOfWeek];
                              }

                              // Se ainda assim não houver horário (salão novo), assume padrão aberto 09:00-18:00
                              if (!daySchedule) {
                                daySchedule = { isOpen: true, start: '09:00', end: '18:00' };
                              }

                              if (!daySchedule.isOpen) {
                                return <div className="col-span-3 text-center p-4 bg-red-50 text-red-600 rounded-xl text-xs font-bold">{currentLang === 'en' ? 'CLOSED ON THIS DAY' : 'FECHADO NESTE DIA'}</div>;
                              }

                              const slots: string[] = [];
                              let current = new Date(`${dateStr}T${daySchedule.start}:00`);
                              const end = new Date(`${dateStr}T${daySchedule.end}:00`);

                              while (current < end) {
                                const timeStr = current.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                                
                                const isOccupied = allOrders.some(order => {
                                  if (order.appointmentDate !== dateStr || order.status === 'cancelled') return false;
                                  const orderStart = new Date(`${dateStr}T${order.appointmentTime}:00`);
                                  const orderDur = order.items.reduce((sum, item) => sum + (item.duration || 0) * item.quantity, 0);
                                  const orderEnd = new Date(orderStart.getTime() + orderDur * 60000);
                                  const isInRange = current >= orderStart && current < orderEnd;
                                  if (isInRange && order.gapStart && order.gapEnd) {
                                    const gapS = new Date(`${dateStr}T${order.gapStart}:00`);
                                    const gapE = new Date(`${dateStr}T${order.gapEnd}:00`);
                                    if (current >= gapS && current < gapE) return false;
                                  }
                                  return isInRange;
                                });

                                if (!isOccupied) {
                                  // Usamos apenas a duração do que está sendo agendado agora
                                  const effectiveDuration = unscheduledDuration || cartTotalDuration;
                                  const slotEnd = new Date(current.getTime() + effectiveDuration * 60000);
                                  
                                  // Bloqueio contra horários que a PRÓPRIA cliente já reservou nesta sessão
                                  const conflictWithSession = sessionBusyIntervals.some(interval => {
                                    return (current < interval.end && slotEnd > interval.start);
                                  });

                                  if (slotEnd <= end && !conflictWithSession) {
                                    const overlaps = allOrders.some(order => {
                                      if (order.appointmentDate !== dateStr || order.status === 'cancelled') return false;
                                      const oS = new Date(`${dateStr}T${order.appointmentTime}:00`);
                                      const oD = order.items.reduce((sum, i) => sum + (i.duration || 0) * i.quantity, 0);
                                      const oE = new Date(oS.getTime() + oD * 60000);
                                      const overlap = (current < oE && slotEnd > oS);
                                      if (overlap && order.gapStart && order.gapEnd) {
                                        const gS = new Date(`${dateStr}T${order.gapStart}:00`);
                                        const gE = new Date(`${dateStr}T${order.gapEnd}:00`);
                                        if (current >= gS && slotEnd <= gE) return false;
                                      }
                                      return overlap;
                                    });
                                    if (!overlaps) slots.push(timeStr);
                                  }
                                }
                                current = new Date(current.getTime() + 30 * 60000);
                              }

                              if (slots.length === 0) return <div className="col-span-3 text-center p-4 bg-gray-50 opacity-60 rounded-xl text-xs">{currentLang === 'en' ? 'No available slots' : 'Sem horários disponíveis'}</div>;

                              return slots.map(slot => (
                                <button 
                                  key={slot}
                                  onClick={() => setFormData({ ...formData, appointmentTime: slot })}
                                  className={cn(
                                    "p-3 rounded-xl border text-sm font-bold transition-all text-black",
                                    formData.appointmentTime === slot 
                                    ? "text-white shadow-lg scale-105" 
                                    : "hover:bg-gray-50"
                                  )}
                                  style={formData.appointmentTime === slot ? { backgroundColor: settings.primaryColor } : {}}
                                >
                                  {slot}
                                </button>
                              ));
                            })()}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-4">
                      <button onClick={() => setCheckoutStep('summary')} className="flex-1 py-4 border rounded-xl font-bold opacity-60 text-black">{t.back}</button>
                      <button 
                        disabled={!formData.appointmentDate || !formData.appointmentTime}
                        onClick={() => {
                          const newCart = cart.map(item => {
                            if (!item.appointmentTime) {
                              return { ...item, appointmentDate: formData.appointmentDate, appointmentTime: formData.appointmentTime };
                            }
                            return item;
                          });
                          setCart(newCart);
                          
                          const remainingDepts = [
                            { id: 'hair', show: settings.showHair !== false },
                            { id: 'makeup', show: settings.showMakeup !== false },
                            { id: 'nails', show: settings.showNails !== false }
                          ].filter(d => d.show && !newCart.some(item => item.department === d.id));

                          if (remainingDepts.length > 0) {
                            setCheckoutStep('upsell');
                          } else {
                            setCheckoutStep('form');
                          }
                        }}
                        className="flex-[2] py-4 rounded-xl text-white font-bold disabled:opacity-30 transition-all shadow-xl"
                        style={{ backgroundColor: settings.primaryColor }}
                      >
                        {t.next}
                      </button>
                    </div>
                  </div>
                ) : checkoutStep === 'upsell' ? (
                  <div className="space-y-8 py-4">
                    <div className="text-center space-y-4">
                      <div 
                        className="w-20 h-20 rounded-full flex items-center justify-center mx-auto shadow-inner"
                        style={{ backgroundColor: `${settings.primaryColor}15`, color: settings.primaryColor }}
                      >
                        <Sparkles size={40} />
                      </div>
                      <h3 className="text-2xl font-serif font-bold text-black px-4 leading-tight">{t.upsellTitle}</h3>
                      <p className="text-sm opacity-60 px-6 italic font-medium">{t.upsellText}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { id: 'hair', label: settings.hairLabel || 'CABELO', icon: Scissors, show: settings.showHair !== false },
                        { id: 'makeup', label: settings.makeupLabel || 'MAQUIAGEM', icon: Palette, show: settings.showMakeup !== false },
                        { id: 'nails', label: settings.nailsLabel || 'UNHAS', icon: Sparkles, show: settings.showNails !== false }
                      ].filter(d => d.show && !cart.some(item => item.department === d.id)).map(dept => (
                        <button 
                          key={dept.id}
                          onClick={() => {
                            setIsModalOpen(false);
                            setSelectedDepartment(dept.id as any);
                            toast.info(currentLang === 'pt' ? `Agora você pode adicionar serviços de ${dept.label}!` : `Now you can add ${dept.label} services!`);
                          }}
                          className="flex flex-col items-center gap-2 p-4 glass rounded-2xl hover:scale-105 transition-all text-black border border-white/20"
                        >
                          <dept.icon size={28} style={{ color: settings.primaryColor }} />
                          <span className="text-[10px] font-bold uppercase tracking-wider">{dept.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col gap-3 pt-4">
                      <button 
                        onClick={() => setCheckoutStep('form')}
                        className="w-full py-4 rounded-xl text-white font-bold text-lg shadow-xl"
                        style={{ backgroundColor: settings.primaryColor }}
                      >
                        {t.upsellSkip}
                      </button>
                      <button 
                        onClick={() => setCheckoutStep('schedule')}
                        className="w-full py-2 text-xs font-bold opacity-40 uppercase tracking-widest text-black"
                      >
                        {t.back}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="text-center space-y-1">
                      <h3 className="text-xl font-serif font-bold" style={{ color: '#000000' }}>{t.orderDetails}</h3>
                      {(() => {
                        const sessionTimes = cart.map(item => {
                          const product = products.find(p => p.id === item.productId);
                          const date = item.appointmentDate || formData.appointmentDate;
                          const time = item.appointmentTime || formData.appointmentTime;
                          const start = new Date(`${date}T${time}:00`);
                          const duration = ((product?.duration || 0) + (item.variation?.duration || 0)) * item.quantity;
                          const end = new Date(start.getTime() + duration * 60000);
                          return { start, end };
                        });
                        
                        if (sessionTimes.length > 0 && sessionTimes.every(s => !isNaN(s.start.getTime()))) {
                          const earliestStart = new Date(Math.min(...sessionTimes.map(s => s.start.getTime())));
                          const latestEnd = new Date(Math.max(...sessionTimes.map(s => s.end.getTime())));
                          const startStr = earliestStart.toLocaleTimeString(currentLang === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' });
                          const endStr = latestEnd.toLocaleTimeString(currentLang === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' });
                          return (
                            <div className="inline-block mt-2 px-4 py-1.5 rounded-full bg-pink-50 border border-pink-100 text-pink-700 text-xs font-bold uppercase tracking-wider">
                              {currentLang === 'en' ? `Your Session: ${startStr} to ${endStr}` : `Sua Sessão: ${startStr} às ${endStr}`}
                            </div>
                          );
                        }
                        return null;
                      })()}
                      {settings.checkoutTitle && (
                        <p className="text-sm font-medium italic leading-relaxed px-4" style={{ color: '#000000' }}>
                          {settings.checkoutTitle}
                        </p>
                      )}
                    </div>

                    {(settings.infoBlock1Title || settings.infoBlock1Text || settings.infoBlock2Title || settings.infoBlock2Text) && (
                      <div className="grid grid-cols-1 gap-3">
                        {settings.infoBlock1Title && (
                          <div className="bg-white/50 p-4 rounded-2xl border border-white/20 shadow-sm">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#000000' }}>{settings.infoBlock1Title}</h4>
                            <p className="text-[10px] leading-relaxed" style={{ color: '#000000' }}>{settings.infoBlock1Text}</p>
                          </div>
                        )}
                        {settings.infoBlock2Title && (
                          <div className="bg-white/50 p-4 rounded-2xl border border-white/20 shadow-sm">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#000000' }}>{settings.infoBlock2Title}</h4>
                            <p className="text-[10px] leading-relaxed" style={{ color: '#000000' }}>{settings.infoBlock2Text}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <form onSubmit={handleFinalizar} className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">{t.fullName} *</label>
                        <input 
                          required
                          type="text" 
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.nome}
                          onChange={e => setFormData({...formData, nome: e.target.value})}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.phone} *</label>
                          <input 
                            required
                            type="tel" 
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.telefone}
                            onChange={e => {
                              let val = e.target.value.replace(/\D/g, '');
                              const countryCode = settings.whatsappCountryCode || '+55';
                              if (countryCode === '+1') {
                                if (val.length > 10) val = val.slice(0, 10);
                                if (val.length > 6) val = `(${val.slice(0, 3)}) ${val.slice(3, 6)}-${val.slice(6)}`;
                                else if (val.length > 3) val = `(${val.slice(0, 3)}) ${val.slice(3)}`;
                              } else {
                                if (val.length > 11) val = val.slice(0, 11);
                                if (val.length > 7) val = `(${val.slice(0, 2)}) ${val.slice(2, 7)}-${val.slice(7)}`;
                                else if (val.length > 2) val = `(${val.slice(0, 2)}) ${val.slice(2)}`;
                              }
                              setFormData({...formData, telefone: val});
                            }}
                            placeholder={settings.whatsappCountryCode === '+1' ? '(999) 999-9999' : '(99) 99999-9999'}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.instagram} *</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">@</span>
                            <input 
                              required
                              type="text" 
                              className="w-full p-3 pl-8 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                              style={{ '--tw-ring-color': settings.primaryColor } as any}
                              value={formData.instagram}
                              onChange={e => setFormData({...formData, instagram: e.target.value.replace('@', '')})}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">
                            {t.birthday} *
                          </label>
                          <input 
                            required
                            type="text" 
                            placeholder={t.birthdayPlaceholder}
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.aniversario}
                            onChange={e => {
                              let val = e.target.value.replace(/\D/g, '');
                              if (val.length > 4) val = val.slice(0, 4);
                              if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
                              setFormData({...formData, aniversario: val});
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.email} *</label>
                          <input 
                            required
                            type="email" 
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.email}
                            onChange={e => setFormData({...formData, email: e.target.value})}
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.pickupDate}</label>
                          <input 
                            required
                            type="date" 
                            placeholder={t.pickupDatePlaceholder}
                            className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                            style={{ '--tw-ring-color': settings.primaryColor } as any}
                            value={formData.appointmentDate}
                            onChange={e => setFormData({...formData, appointmentDate: e.target.value})}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold uppercase text-black">{t.appointmentTime}</label>
                          <div className="flex gap-2">
                            <input 
                              required
                              type="text" 
                              placeholder="00:00"
                              className="flex-1 p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                              style={{ '--tw-ring-color': settings.primaryColor } as any}
                              value={formData.appointmentTime.split(' ')[0] || ''}
                              onChange={e => {
                                let val = e.target.value.replace(/\D/g, '');
                                if (val.length > 4) val = val.slice(0, 4);
                                if (val.length > 2) val = val.slice(0, 2) + ':' + val.slice(2);
                                const period = formData.appointmentTime.split(' ')[1] || 'AM';
                                setFormData({...formData, appointmentTime: `${val} ${period}`});
                              }}
                            />
                            <select 
                              className="w-20 p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black bg-white"
                              style={{ '--tw-ring-color': settings.primaryColor } as any}
                              value={formData.appointmentTime.split(' ')[1] || 'AM'}
                              onChange={e => {
                                const time = formData.appointmentTime.split(' ')[0] || '00:00';
                                setFormData({...formData, appointmentTime: `${time} ${e.target.value}`});
                              }}
                            >
                              <option value="AM">AM</option>
                              <option value="PM">PM</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-black">{t.observation}</label>
                        <textarea 
                          rows={2}
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.observacao}
                          onChange={e => setFormData({...formData, observacao: e.target.value})}
                        />
                      </div>

                      <div className="space-y-2 mt-4">
                        <label className="text-xs font-bold uppercase text-black">
                          {currentLang === 'en' ? 'Select Payment Amount' : 'Selecione o Valor do Pagamento'}
                        </label>
                        <select 
                          id="paymentType"
                          value={selectedPaymentPrice}
                          onChange={(e) => setSelectedPaymentPrice(e.target.value)}
                          className="w-full p-4 rounded-xl border border-gray-300 focus:ring-2 outline-none text-black bg-white/60 appearance-none shadow-sm font-medium cursor-pointer"
                          style={{ 
                            '--tw-ring-color': settings.primaryColor,
                            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
                            backgroundRepeat: 'no-repeat',
                            backgroundPosition: 'right 1rem center',
                            backgroundSize: '1.25rem'
                          } as any}
                        >
                          <option value={cartTotal.toFixed(2)}>
                            {currentLang === 'en' ? `Full Payment ($${cartTotal.toFixed(2)})` : `Pagamento Total ($${cartTotal.toFixed(2)})`}
                          </option>
                          <option value={(cartTotal * 0.5).toFixed(2)}>
                            {currentLang === 'en' ? `Partial Payment - 50% ($${(cartTotal * 0.5).toFixed(2)})` : `Pagamento Parcial - 50% ($${(cartTotal * 0.5).toFixed(2)})`}
                          </option>
                          <option value="30.00">
                            {currentLang === 'en' ? `Reservation Fee Only ($30.00)` : `Somente Taxa de Reserva ($30.00)`}
                          </option>
                        </select>
                      </div>

                      <div className="flex gap-3 pt-6">
                        <button 
                          type="button"
                          onClick={() => setCheckoutStep('summary')}
                          className="px-6 py-4 rounded-xl bg-white border border-gray-200 font-bold active:scale-95 transition-all"
                          style={{ color: '#000000' }}
                        >
                          {t.back}
                        </button>
                        <button 
                          type="button"
                          disabled={!formData.nome || !formData.telefone || !formData.email || !formData.instagram || !formData.aniversario}
                          className="snipcart-add-item flex-grow py-4 rounded-xl text-white font-bold text-lg shadow-xl transition-all active:scale-95 disabled:opacity-30 disabled:scale-100"
                          style={{ backgroundColor: settings.primaryColor }}
                          data-item-id={settings.slug || 'easy-beauty-service'}
                          data-item-name={`${settings.brandName || 'Easy Beauty'} - ${t.whatsappOrder}`}
                          data-item-price={selectedPaymentPrice}
                          data-item-url={`https://easybeautystripe.vercel.app?id=${settings.slug || 'easy-beauty-service'}&price=${selectedPaymentPrice}&name=${encodeURIComponent(`${settings.brandName || 'Easy Beauty'} - ${t.whatsappOrder}`)}`}
                          data-item-description={`${t.fullName}: ${formData.nome} | ${t.pickupDate}: ${formData.appointmentDate} ${formData.appointmentTime}`}
                        >
                          {currentLang === 'en' ? 'Pay and Book Appointment' : 'Pagar e Confirmar Agendamento'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCustomModalOpen && selectedProductForCustom && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCustomModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-[#ece6db] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-white/30">
                <h2 className="text-2xl font-serif font-bold" style={{ color: '#000000' }}>{t.customCakeTitle}</h2>
                <button 
                  onClick={() => setIsCustomModalOpen(false)} 
                  className="p-2 hover:bg-white/50 rounded-full transition-colors"
                  style={{ color: '#000000' }}
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto space-y-8 custom-scrollbar">
                {selectedProductForCustom.variations && selectedProductForCustom.variations.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>{currentLang === 'en' ? 'Choose Type / Length' : 'Choose Type / Length'}</h3>
                    <div className="grid grid-cols-1 gap-2">
                      {selectedProductForCustom.variations.map((v, i) => (
                        <button 
                          key={i}
                          onClick={() => setVariationSelection(v)}
                          className={cn(
                            "flex items-center justify-between p-4 rounded-2xl border-2 transition-all",
                            variationSelection?.name === v.name 
                            ? "bg-black text-white border-black shadow-lg" 
                            : "bg-white/40 border-white/20 hover:border-black/20"
                          )}
                        >
                          <div className="text-left font-bold">
                            <div className="text-sm">{v.name}</div>
                            {v.duration > 0 && <div className="text-[10px] opacity-60">+{v.duration} min</div>}
                          </div>
                          <div className="text-sm font-bold">
                            {v.price > 0 ? `+ ${currencySymbol} ${v.price.toFixed(2)}` : (currentLang === 'en' ? 'Included' : 'Included')}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProductForCustom.ingredients && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>{t.excludeIngredients}</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProductForCustom.ingredients.split(',').map((ingredient, idx) => {
                        const name = ingredient.trim();
                        const isSelected = mealSelections.removals.includes(name);
                        return (
                          <button 
                            key={idx}
                            onClick={() => {
                              if (isSelected) {
                                setMealSelections({
                                  ...mealSelections,
                                  removals: mealSelections.removals.filter(r => r !== name)
                                });
                              } else {
                                setMealSelections({
                                  ...mealSelections,
                                  removals: [...mealSelections.removals, name]
                                });
                              }
                            }}
                            className={cn(
                              "px-4 py-2 rounded-full border-2 font-bold transition-all text-sm",
                              isSelected 
                                ? "bg-red-500 border-red-500 text-white shadow-md" 
                                : "bg-white/50 border-transparent text-black"
                            )}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedProductForCustom.allowedSides && selectedProductForCustom.allowedSides.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>{t.chooseSides}</h3>
                    <div className="grid grid-cols-1 gap-2">
                      {selectedProductForCustom.allowedSides.map(sideId => {
                        const side = sides.find(s => s.id === sideId);
                        if (!side) return null;
                        const isSelected = mealSelections.sides.some(s => s.id === side.id);
                        return (
                          <button 
                            key={side.id}
                            onClick={() => {
                              if (isSelected) {
                                setMealSelections({
                                  ...mealSelections,
                                  sides: mealSelections.sides.filter(s => s.id !== side.id)
                                });
                              } else {
                                setMealSelections({
                                  ...mealSelections,
                                  sides: [...mealSelections.sides, side]
                                });
                              }
                            }}
                            className={cn(
                              "p-4 rounded-xl border-2 font-bold transition-all flex justify-between items-center",
                              isSelected 
                                ? "bg-white border-blue-500 text-blue-600 shadow-md" 
                                : "bg-white/50 border-transparent text-black"
                            )}
                          >
                            <span>{side.name}</span>
                            <span className="text-xs opacity-60">
                              {side.price > 0 ? `+ ${currencySymbol} ${side.price.toFixed(2)}` : (currentLang === 'en' ? 'Free' : 'Free')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 bg-white/30 border-t border-gray-200">
                <button 
                  onClick={addMealToCart}
                  disabled={selectedProductForCustom.variations && selectedProductForCustom.variations.length > 0 && !variationSelection}
                  className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95 disabled:opacity-30 disabled:scale-100"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  {t.addToCart}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {selectedProductForDetails && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-[2rem] w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] shadow-2xl"
            >
              <div className="relative h-64 flex-shrink-0">
                <img src={selectedProductForDetails.image} className="w-full h-full object-cover" />
                <button 
                  onClick={() => setSelectedProductForDetails(null)}
                  className="absolute top-4 right-4 p-2 bg-black/40 text-white rounded-full backdrop-blur-md hover:bg-black/60 transition-all"
                >
                  <X size={24} />
                </button>
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent text-white">
                  <h2 className="text-3xl font-serif font-bold leading-tight">{selectedProductForDetails.title}</h2>
                  {selectedProductForDetails.duration && (
                    <div className="flex items-center gap-1.5 text-xs font-bold opacity-80 uppercase tracking-wider mt-1">
                      <Clock size={12} /> {formatDuration(selectedProductForDetails.duration)}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-8 space-y-6 overflow-y-auto custom-scrollbar flex-grow">
                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: settings.primaryColor }}>{currentLang === 'en' ? 'About this procedure' : 'About this procedure'}</h3>
                  <p className="text-lg leading-relaxed whitespace-pre-wrap italic font-serif" style={{ color: settings.primaryColor }}>
                    {selectedProductForDetails.description || (currentLang === 'en' ? 'No detailed description available.' : 'No detailed description available.')}
                  </p>
                </div>

                <div className="pt-6 flex flex-col items-center gap-4" style={{ borderTop: `1px solid ${settings.primaryColor}20` }}>
                  <div className="text-center">
                    <span className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: settings.primaryColor }}>{currentLang === 'en' ? 'Starting at' : 'Starting at'}</span>
                    <span className="text-4xl font-bold" style={{ color: settings.primaryColor }}>
                      {currencySymbol} {(Number(selectedProductForDetails.price) > 0 ? Number(selectedProductForDetails.price) : (Number(selectedProductForDetails.oldPrice) || 0)).toFixed(2)}
                    </span>
                  </div>

                  <button 
                    onClick={() => {
                      addToCart(selectedProductForDetails);
                      setSelectedProductForDetails(null);
                    }}
                    className="w-full py-4 rounded-xl text-white font-bold text-lg shadow-xl"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    {currentLang === 'en' ? 'SCHEDULE THIS SERVICE' : 'SCHEDULE THIS SERVICE'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
