import React, { useState, useEffect, useMemo } from 'react';
import { db, auth } from '../firebase';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { 
  collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, setDoc, 
  query, orderBy 
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { Product, Order, Settings, Category, Side, CustomerRecord, Holiday } from '../types';
import { 
  Settings as SettingsIcon, Package, History, LogOut, Plus, Trash2, Edit2, 
  Save, X, Copy, CheckCircle2, Loader2, Layers, Image as ImageIcon,
  ArrowUp, ArrowDown, MessageCircle, MessageSquare, Calendar, Printer, Cake, Eye, EyeOff,
  DollarSign, Coins, ChevronDown, ChevronUp, Users, FlaskConical,
  Scissors, Palette, Sparkles, MapPin, Globe, Sparkles as SparklesAI,
  ArrowLeft, ChevronRight, Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import { DEFAULT_LOGO } from '../constants';


const DeptLogin = ({ 
  dept, 
  settings, 
  password, 
  onPasswordChange, 
  onLogin 
}: { 
  dept: 'hair' | 'makeup' | 'nails';
  settings: Settings;
  password: string;
  onPasswordChange: (val: string) => void;
  onLogin: () => void;
}) => {
  const label = dept === 'hair' ? 'Hair' : dept === 'makeup' ? 'Makeup' : 'Nails';
  
  const deptImages = {
    hair: settings.hairIcon || "https://i.ibb.co/C3yNR5zM/black-hair.png",
    makeup: settings.makeupIcon || "https://i.ibb.co/Qg2PjTC/make.png",
    nails: settings.nailsIcon || "https://i.ibb.co/Xx8KrB9k/unhas.png"
  };

  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 space-y-8 animate-in fade-in zoom-in duration-500">
      <div className="w-52 h-52 rounded-full bg-white p-1 shadow-2xl overflow-hidden flex items-center justify-center border-4 border-white">
        <img src={deptImages[dept]} alt={label} className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
      </div>
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-serif font-bold italic" style={{ color: settings.primaryColor }}>Access: {label}</h2>
        <p className="text-sm opacity-60">Enter the department password to continue</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onLogin(); }} className="w-full max-w-xs space-y-4">
        <input
          type="password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          className="w-full p-4 rounded-2xl bg-white border-2 border-black/5 shadow-inner text-center font-bold tracking-widest outline-none focus:border-black/10 transition-all font-sans"
          placeholder="••••"
          autoFocus
        />
        <button 
          type="submit"
          className="w-full py-4 rounded-2xl text-white font-bold shadow-lg hover:opacity-90 transition-all active:scale-[0.98] font-sans"
          style={{ backgroundColor: settings.primaryColor }}
        >
          Enter Department
        </button>
      </form>
    </div>
  );
};

export default function Admin({ settings, setSettings, setIsAdmin }: { 
  settings: Settings, 
  setSettings: React.Dispatch<React.SetStateAction<Settings>>,
  setIsAdmin: React.Dispatch<React.SetStateAction<boolean>>
}) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState('');
  const [deptPasswords, setDeptPasswords] = useState({
    hair: '',
    makeup: '',
    nails: ''
  });
  const [deptLoggedIn, setDeptLoggedIn] = useState({
    hair: false,
    makeup: false,
    nails: false
  });
  const [orderDeptToLogin, setOrderDeptToLogin] = useState<'hair' | 'makeup' | 'nails' | null>(null);
  const [activeTab, setActiveTab] = useState<'settings' | 'hair' | 'makeup' | 'nails' | 'orders' | 'categories' | 'sides' | 'customers' | 'holidays' | 'seo'>('orders');
  const [sides, setSides] = useState<Side[]>([]);
  const [newSide, setNewSide] = useState<Partial<Side>>({ name: '', price: 0 });
  const [isEditingSide, setIsEditingSide] = useState<Side | null>(null);
  const [sidePriceInput, setSidePriceInput] = useState('');
  
  const [customerRecords, setCustomerRecords] = useState<CustomerRecord[]>([]);
  const [newFormula, setNewFormula] = useState('');
  const [formulaPhotos, setFormulaPhotos] = useState<string[]>([]);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [isEditingProduct, setIsEditingProduct] = useState<Product | null>(null);
  const [newProduct, setNewProduct] = useState<Omit<Product, 'id'>>({
    title: '',
    description: '',
    price: 0,
    oldPrice: 0,
    priceType: 'fixed',
    duration: 0,
    gender: 'feminino',
    image: '',
    categoryId: '',
    isMeal: false,
    ingredients: '',
    allowedSides: [],
    isActive: true
  });
  const [priceInput, setPriceInput] = useState('');
  const [durationHours, setDurationHours] = useState('0');
  const [durationMinutes, setDurationMinutes] = useState('0');

  const [isEditingCategory, setIsEditingCategory] = useState<Category | null>(null);
  const [newCategory, setNewCategory] = useState<{title: string, order: number, department?: 'hair' | 'makeup' | 'nails'}>({ title: '', order: 0 });

  const [copied, setCopied] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [customerDeptFilter, setCustomerDeptFilter] = useState<'all' | 'hair' | 'makeup' | 'nails'>('all');
  const [customerDeptToLogin, setCustomerDeptToLogin] = useState<'hair' | 'makeup' | 'nails' | null>(null);
  const [orderDeptFilter, setOrderDeptFilter] = useState<'all' | 'hair' | 'makeup' | 'nails'>('all');
  const [showBirthdaysOnly, setShowBirthdaysOnly] = useState(false);
  const [showBatchSummary, setShowBatchSummary] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('pending');
  const [isEditingOrder, setIsEditingOrder] = useState<Order | null>(null);
  const [isEditingCustomer, setIsEditingCustomer] = useState<any | null>(null);
  const [editCustomerForm, setEditCustomerForm] = useState<any>({});
  const [editOrderForm, setEditOrderForm] = useState<Partial<Order>>({});
  const [oldPriceInput, setOldPriceInput] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayDepts, setNewHolidayDepts] = useState<('all' | 'hair' | 'makeup' | 'nails')[]>(['all']);

  const [isOpeningGap, setIsOpeningGap] = useState<Order | null>(null);
  const [gapInput, setGapInput] = useState({ start: '', end: '' });

  const currentDepartment = activeTab === 'hair' ? 'hair' : activeTab === 'makeup' ? 'makeup' : activeTab === 'nails' ? 'nails' : undefined;
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);
  const [expandedCustomers, setExpandedCustomers] = useState<string[]>([]);
  const [isAttendingOrder, setIsAttendingOrder] = useState<Order | null>(null);
  const [isGeneratingSEO, setIsGeneratingSEO] = useState(false);
  const [reminderMode, setReminderMode] = useState<'today' | '48h' | null>(null);
  const [attendingStep, setAttendingStep] = useState(1);
  const [showGiftVoucher, setShowGiftVoucher] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const uniqueCustomers = useMemo(() => {
    const customerMap = new Map<string, {
      name: string;
      phone: string;
      instagram?: string;
      email: string;
      birthday: string;
      address: string;
      orderLanguage?: string;
      lastOrder: any;
      totalOrders: number;
      departments: Set<string>;
    }>();

    orders.forEach(order => {
      const key = (order.phone || order.email || order.customerName).toLowerCase();
      const orderDepts = order.items?.map(i => i.department).filter(Boolean) || [];

      if (!customerMap.has(key)) {
        customerMap.set(key, {
          name: order.customerName,
          phone: order.phone,
          instagram: order.instagram,
          email: order.email,
          birthday: order.birthday,
          address: order.address,
          orderLanguage: order.orderLanguage,
          lastOrder: order.createdAt,
          totalOrders: 1,
          departments: new Set(orderDepts as string[])
        });
      } else {
        const existing = customerMap.get(key)!;
        existing.totalOrders += 1;
        orderDepts.forEach(d => existing.departments.add(d as string));
        if (order.createdAt?.toDate && existing.lastOrder?.toDate) {
          if (order.createdAt.toDate() > existing.lastOrder.toDate()) {
            existing.lastOrder = order.createdAt;
            existing.name = order.customerName;
            existing.instagram = order.instagram;
            existing.birthday = order.birthday;
            existing.address = order.address;
            existing.orderLanguage = order.orderLanguage;
          }
        }
      }
    });

    return Array.from(customerMap.values());
  }, [orders]);

  const slugify = (text: string) => {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-');
  };

  const handleBrandNameChange = (name: string) => {
    setSettings(prev => ({
      ...prev,
      brandName: name,
      slug: slugify(name)
    }));
  };

  const handleWhatsappChange = (value: string) => {
    const digits = value.replace(/\D/g, '');
    let formatted = digits;
    
    // USA: (XXX) XXX-XXXX
    if (digits.length <= 10) {
      formatted = digits.replace(/^(\d{3})(\d)/g, '($1) $2');
      formatted = formatted.replace(/(\d{3})(\d)/, '$1-$2');
    } else {
      formatted = digits.slice(0, 10).replace(/^(\d{3})(\d)/g, '($1) $2');
      formatted = formatted.replace(/(\d{3})(\d)/, '$1-$2');
    }
    
    setSettings(prev => ({ ...prev, whatsappNumber: formatted }));
  };

  useEffect(() => {
    if (!isLoggedIn) return;
    setLoading(true);

    const unsubProducts = onSnapshot(query(collection(db, 'produtos'), orderBy('title')), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
      setLoading(false);
    });

    const unsubCategories = onSnapshot(query(collection(db, 'categorias'), orderBy('order', 'asc')), (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    });

    const unsubOrders = onSnapshot(query(collection(db, 'pedidos'), orderBy('createdAt', 'desc')), (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
    });

    const unsubSides = onSnapshot(collection(db, 'acompanhamentos'), (snapshot) => {
      setSides(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Side)));
    });

    const unsubRecords = onSnapshot(collection(db, 'clientes_historico'), (snapshot) => {
      setCustomerRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CustomerRecord)));
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubOrders();
      unsubSides();
      unsubRecords();
    };
  }, [isLoggedIn]);

  const handleDeptLogin = (dept: 'hair' | 'makeup' | 'nails') => {
    const label = dept === 'hair' ? 'Hair' : dept === 'makeup' ? 'Makeup' : 'Nails';
    const deptPasswordInput = dept === 'hair' ? deptPasswords.hair : dept === 'makeup' ? deptPasswords.makeup : deptPasswords.nails;
    const correctPassword = dept === 'hair' ? settings.hairPassword : dept === 'makeup' ? settings.makeupPassword : settings.nailsPassword;
    
    const defaultPasswords = {
      hair: '1111',
      makeup: '2222',
      nails: '3333'
    };

    const targetPassword = correctPassword || defaultPasswords[dept];
    
    if (deptPasswordInput.trim() === targetPassword.trim()) {
      setDeptLoggedIn({
        hair: false,
        makeup: false,
        nails: false,
        [dept]: true
      });
      toast.success(`Access granted for ${label}!`);
    } else {
      toast.error('Incorrect password!');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = settings?.adminPassword || 'admin123';
    if (password === correctPassword) {
      try {
        await signInAnonymously(auth);
        setIsLoggedIn(true);
        toast.success('Login successful!');
      } catch (error) {
        console.error('Error authenticating with Firebase:', error);
        toast.error('Error connecting to server. Please try again.');
      }
    } else {
      toast.error('Incorrect password!');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void, isGallery: boolean = false) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.src = reader.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_WIDTH = isGallery ? 800 : 1200;
          const MAX_HEIGHT = isGallery ? 800 : 1200;
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL('image/jpeg', isGallery ? 0.5 : 0.7);
          callback(compressedBase64);
        };
      };
      reader.readAsDataURL(file);
    }
  };

  const saveSettings = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'configuracoes', 'geral'), settings);
      toast.success('Settings saved successfully!');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving settings:', err);
      toast.error('Error saving settings.');
    } finally {
      setTimeout(() => setIsSaving(false), 500);
    }
  };

  const generateSEO = async () => {
    if (!settings.businessDescription) {
      toast.error('Please describe your business first.');
      return;
    }
    setIsGeneratingSEO(true);
    try {
      const ai = new GoogleGenAI({ apiKey: (process.env as any).GEMINI_API_KEY });
      const prompt = `
        You are a senior SEO and digital marketing expert for beauty salons.
        Based on the business description below, provide a complete SEO report in English.
        
        Business Description: ${settings.businessDescription}
        
        The report must include:
        1. 10 High-volume, low-difficulty keywords.
        2. One irresistible Title Tag suggestion.
        3. One optimized Meta-Description.
        4. Content tips for blog/social media to attract local clients.
        5. Tips on how to optimize results in Google Business Profile (Google My Business).
        
        Format the result in elegant Markdown, using headers, lists, and bold.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      if (response.text) {
        const newReport = {
          id: Date.now().toString(),
          date: new Date().toLocaleString('en-US'),
          businessDescription: settings.businessDescription,
          analysis: response.text
        };
        const newSettings = { 
          ...settings, 
          seoAnalysis: response.text, 
          seoHistory: [newReport, ...(settings.seoHistory || [])]
        };
        setSettings(newSettings);
        await setDoc(doc(db, 'configuracoes', 'geral'), newSettings);
        toast.success('SEO report generated successfully!');
      }
    } catch (error) {
      console.error('Error generating SEO:', error);
      toast.error('Failed to generate SEO report. Check your connection.');
    } finally {
      setIsGeneratingSEO(false);
    }
  };

  const deleteSEOReport = async (reportId: string) => {
    const newHistory = settings.seoHistory?.filter(r => r.id !== reportId) || [];
    const newSettings = { 
      ...settings, 
      seoHistory: newHistory,
      // If deleting the current active analysis, set to most recent or empty
      seoAnalysis: settings.seoHistory?.find(r => r.id === reportId)?.analysis === settings.seoAnalysis 
        ? (newHistory[0]?.analysis || '') 
        : settings.seoAnalysis
    };
    setSettings(newSettings);
    await setDoc(doc(db, 'configuracoes', 'geral'), newSettings);
    toast.success('Report deleted.');
  };

  const handlePriceChange = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (!digits) {
      setPriceInput('0.00');
      setNewProduct(prev => ({ ...prev, price: 0 }));
      return;
    }
    const numericValue = parseInt(digits) / 100;
    const formatted = numericValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    setPriceInput(formatted);
    setNewProduct(prev => ({ ...prev, price: numericValue }));
  };

  const handleOldPriceChange = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (!digits) {
      setOldPriceInput('0.00');
      setNewProduct(prev => ({ ...prev, oldPrice: 0 }));
      return;
    }
    const numericValue = parseInt(digits) / 100;
    const formatted = numericValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    setOldPriceInput(formatted);
    setNewProduct(prev => ({ ...prev, oldPrice: numericValue }));
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!newProduct.title || !newProduct.categoryId) {
        toast.error('Please fill in the title and category.');
        return;
      }

      const totalDuration = (parseInt(durationHours) * 60) + (parseInt(durationMinutes) || 0);

      const productData = { 
        ...newProduct, 
        department: currentDepartment || newProduct.department 
      };

      if (isEditingProduct) {
        await updateDoc(doc(db, 'produtos', isEditingProduct.id), {
          ...productData,
          duration: totalDuration
        });
        setIsEditingProduct(null);
        toast.success('Service updated successfully!');
      } else {
        await addDoc(collection(db, 'produtos'), { 
          ...productData, 
          isActive: true,
          duration: totalDuration 
        });
        toast.success('Service added successfully!');
      }
      setNewProduct({ 
        title: '', description: '', price: 0, image: '', categoryId: '', isMeal: false,
        ingredients: '', allowedSides: [], isActive: true, oldPrice: 0, duration: 0, gender: 'feminino',
        variations: [], priceType: 'fixed'
      });
      setPriceInput('');
      setOldPriceInput('');
      setDurationHours('0');
      setDurationMinutes('0');
    } catch (err) {
      toast.error('Error saving service.');
    }
  };

  const toggleProductStatus = async (product: Product) => {
    try {
      await updateDoc(doc(db, 'produtos', product.id), { isActive: product.isActive === false ? true : false });
    } catch (err) {
      alert('Error changing product status.');
    }
  };

  const moveCategory = async (id: string, direction: 'up' | 'down') => {
    const index = categories.findIndex(c => c.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === categories.length - 1) return;
    const otherIndex = direction === 'up' ? index - 1 : index + 1;
    const current = categories[index];
    const other = categories[otherIndex];
    const currentOrder = current.order ?? index;
    const otherOrder = other.order ?? otherIndex;
    let newCurrentOrder = otherOrder;
    let newOtherOrder = currentOrder;
    if (newCurrentOrder === newOtherOrder) {
      newCurrentOrder = direction === 'up' ? newOtherOrder - 1 : newOtherOrder + 1;
    }
    await updateDoc(doc(db, 'categorias', current.id), { order: newCurrentOrder });
    await updateDoc(doc(db, 'categorias', other.id), { order: newOtherOrder });
  };

  const handleAddSide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSide.name) return;
    try {
      if (isEditingSide) {
        await updateDoc(doc(db, 'acompanhamentos', isEditingSide.id), newSide);
        toast.success('Acompanhamento atualizado!');
      } else {
        await addDoc(collection(db, 'acompanhamentos'), newSide);
        toast.success('Acompanhamento adicionado!');
      }
      setNewSide({ name: '', price: 0 });
      setSidePriceInput('');
      setIsEditingSide(null);
    } catch (error) {
      toast.error('Error saving tracking info');
    }
  };

  const deleteSide = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Excluir Acompanhamento',
      message: 'Tem certeza que deseja excluir este acompanhamento?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'acompanhamentos', id));
          toast.success('Acompanhamento excluído!');
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
          toast.error('Error deleting');
        }
      }
    });
  };

  const handleSidePriceChange = (val: string) => {
    setSidePriceInput(val);
    const numeric = parseFloat(val.replace(',', '.'));
    if (!isNaN(numeric)) setNewSide({ ...newSide, price: numeric });
  };

  const handleAddCategory = async (e: React.FormEvent, dept?: 'hair' | 'makeup' | 'nails') => {
    e.preventDefault();
    try {
      if (!newCategory.title) {
        toast.error('Please fill in the category title.');
        return;
      }
      if (isEditingCategory) {
        await updateDoc(doc(db, 'categorias', isEditingCategory.id), { 
          title: newCategory.title,
          department: newCategory.department || dept
        });
        setIsEditingCategory(null);
        toast.success('Category updated successfully!');
      } else {
        const maxOrder = categories.reduce((max, c) => Math.max(max, c.order || 0), 0);
        await addDoc(collection(db, 'categorias'), { 
          title: newCategory.title, 
          order: maxOrder + 1,
          department: dept || newCategory.department
        });
        toast.success('Category added successfully!');
      }
      setNewCategory({ title: '', order: 0 });
    } catch (err: any) {
      toast.error('Error saving category.');
    }
  };

  const deleteProduct = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Excluir Produto',
      message: 'Deseja realmente excluir este produto?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'produtos', id));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          alert('Error deleting product.');
        }
      }
    });
  };

  const deleteCategory = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Excluir Categoria',
      message: 'Deseja realmente excluir esta categoria?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'categorias', id));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          alert('Error deleting category.');
        }
      }
    });
  };

  const deleteOrder = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Order',
      message: 'Do you really want to delete this order?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'pedidos', id));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          alert('Error deleting order.');
        }
      }
    });
  };

  const deleteCustomer = async (customer: any) => {
    const customerId = customer.phone || customer.email || customer.name;
    const customerOrders = orders.filter(o => (o.phone || o.email || o.customerName) === customerId);
    try {
      setIsSaving(true);
      for (const order of customerOrders) await deleteDoc(doc(db, 'pedidos', order.id));
      toast.success('Customer and their orders deleted successfully!');
    } catch (error) {
      toast.error('Error deleting customer');
    } finally {
      setIsSaving(false);
      setConfirmModal(prev => ({ ...prev, isOpen: false }));
    }
  };

  const updateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const originalId = isEditingCustomer.phone || isEditingCustomer.email || isEditingCustomer.name;
    const customerOrders = orders.filter(o => (o.phone || o.email || o.customerName) === originalId);
    try {
      setIsSaving(true);
      for (const order of customerOrders) {
        await updateDoc(doc(db, 'pedidos', order.id), {
          customerName: editCustomerForm.name, phone: editCustomerForm.phone, email: editCustomerForm.email,
          birthday: editCustomerForm.birthday, address: editCustomerForm.address
        });
      }
      toast.success('Customer information updated!');
      setIsEditingCustomer(null);
    } catch (error) {
      toast.error('Error updating customer');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditingOrder) return;
    try {
      await updateDoc(doc(db, 'pedidos', isEditingOrder.id), editOrderForm);
      setIsEditingOrder(null);
    } catch (err) {
      alert('Error updating order.');
    }
  };

  const toggleOrder = (orderId: string) => {
    setExpandedOrders(prev => prev.includes(orderId) ? prev.filter(id => id !== orderId) : [...prev, orderId]);
  };

  const copyLink = () => {
    const url = `${window.location.origin}/?slug=${settings?.slug || 'easy-menu'}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const printOrder = (order: Order) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const dateStr = order.createdAt?.toDate ? order.createdAt.toDate().toLocaleString('pt-BR') : 'N/A';
    let itemsHtml = order.items.map(item => `
      <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #ccc; padding: 4px 0;">
        <span>${item.quantity}x ${item.title}</span>
        <span>${currencySymbol} ${(item.price * item.quantity).toFixed(2).replace('.', ',')}</span>
      </div>
      ${item.mealOptions ? `
        <div style="font-size: 10px; color: #666; margin-left: 10px; margin-bottom: 4px;">
          ${item.mealOptions.removals.length > 0 ? `<div>Remover: ${item.mealOptions.removals.join(', ')}</div>` : ''}
          ${item.mealOptions.sides.length > 0 ? `<div>Acompanhamentos: ${item.mealOptions.sides.map(s => s.name).join(', ')}</div>` : ''}
        </div>
      ` : ''}
    `).join('');
    printWindow.document.write(`
      <html>
        <head>
          <title>Comanda - ${order.customerName}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; width: 80mm; padding: 5mm; margin: 0; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 10px; }
            .section { margin-bottom: 10px; }
            .label { font-weight: bold; font-size: 12px; }
            .value { font-size: 12px; }
            .total { text-align: right; font-weight: bold; font-size: 16px; border-top: 2px solid #000; padding-top: 10px; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header"><h2>${settings.brandName}</h2><p>${dateStr}</p></div>
          <div class="section"><div class="label">CUSTOMER:</div><div class="value">${order.customerName}</div></div>
          <div class="section"><div class="label">TELEFONE:</div><div class="value">${order.phone}</div></div>
          <div class="section"><div class="label">ENDEREÇO:</div><div class="value">${order.address}</div></div>
          <div class="section"><div class="label">ITENS:</div><div>${itemsHtml}</div></div>
          <div class="total">TOTAL: ${currencySymbol} ${order.total.toFixed(2).replace('.', ',')}</div>
          <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const isBirthdayThisWeek = (birthdayStr: string, orderLanguage?: string) => {
    if (!birthdayStr) return false;
    const parts = birthdayStr.split('/');
    if (parts.length < 2) return false;
    const lang = orderLanguage || settings.language;
    let day, month;
    if (lang === 'en') {
      month = parseInt(parts[0]) - 1; day = parseInt(parts[1]);
      if (month > 11) { day = parseInt(parts[0]); month = parseInt(parts[1]) - 1; }
    } else {
      day = parseInt(parts[0]); month = parseInt(parts[1]) - 1;
      if (month > 11) { month = parseInt(parts[0]) - 1; day = parseInt(parts[1]); }
    }
    if (isNaN(day) || isNaN(month) || month < 0 || month > 11) return false;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const bdayThisYear = new Date(today.getFullYear(), month, day);
    const diffDays = Math.ceil((bdayThisYear.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays <= 7) return true;
    const bdayNextYear = new Date(today.getFullYear() + 1, month, day);
    const diffDaysNext = Math.ceil((bdayNextYear.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diffDaysNext >= 0 && diffDaysNext <= 7;
  };

  const parseDateString = (str: string, lang: string) => {
    if (!str) return null;
    const separator = str.includes('/') ? '/' : (str.includes('-') ? '-' : null);
    if (!separator) return null;
    
    const parts = str.split(separator);
    if (parts.length !== 3) return null;
    
    let d: number, m: number, y: number;
    
    // Check if it's YYYY-MM-DD (standard HTML date input format)
    if (parts[0].length === 4) {
      y = parseInt(parts[0]);
      m = parseInt(parts[1]);
      d = parseInt(parts[2].split(' ')[0]); // Handle cases with time
    } 
    // Handle DD/MM/YYYY or MM/DD/YYYY
    else if (lang === 'en') {
      m = parseInt(parts[0]);
      d = parseInt(parts[1]);
      y = parseInt(parts[2].split(' ')[0]);
    } else {
      d = parseInt(parts[0]);
      m = parseInt(parts[1]);
      y = parseInt(parts[2].split(' ')[0]);
    }
    
    if (isNaN(d) || isNaN(m) || isNaN(y) || m > 12 || d > 31) return null;
    
    const date = new Date(y, m - 1, d);
    date.setHours(0, 0, 0, 0);
    return date;
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.customerName.toLowerCase().includes(orderSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    let matchesDate = true;
    if (startDate || endDate) {
      let orderDate = order.pickupDate ? parseDateString(order.pickupDate, order.orderLanguage || settings.language || 'pt') : null;
      if (!orderDate && order.createdAt?.toDate) { orderDate = order.createdAt.toDate(); orderDate.setHours(0, 0, 0, 0); }
      if (orderDate) {
        if (startDate) { const start = parseDateString(startDate, settings.language || 'pt'); if (start && orderDate < start) matchesDate = false; }
        if (endDate) { const end = parseDateString(endDate, settings.language || 'pt'); if (end && orderDate > end) matchesDate = false; }
      } else matchesDate = false;
    }
    const matchesDept = orderDeptFilter === 'all' ||  order.items?.some(i => i.department === orderDeptFilter);
    return matchesSearch && matchesDate && matchesStatus && matchesDept;
  });

  const reminderOrders = useMemo(() => {
    if (!reminderMode) return [];
    
    // Determine the active department
    const activeDept = deptLoggedIn.hair ? 'hair' : deptLoggedIn.makeup ? 'makeup' : deptLoggedIn.nails ? 'nails' : null;
    
    const targetDate = new Date();
    if (reminderMode === '48h') targetDate.setDate(targetDate.getDate() + 2);
    targetDate.setHours(0, 0, 0, 0);

    return orders.filter(order => {
      // Filter by department if one is active
      const matchesDept = !activeDept || order.items?.some(i => i.department === activeDept);
      if (!matchesDept) return false;

      const orderDate = order.appointmentDate ? parseDateString(order.appointmentDate, order.orderLanguage || settings.language || 'pt') : null;
      return orderDate && orderDate.getTime() === targetDate.getTime();
    }).sort((a, b) => {
      const timeA = a.appointmentTime || '00:00';
      const timeB = b.appointmentTime || '00:00';
      return timeA.localeCompare(timeB);
    });
  }, [orders, reminderMode, settings.language, deptLoggedIn]);

  const getReminderMessage = (order: Order, type: 'today' | '48h') => {
    const brand = settings.brandName || 'Easy Beauty';
    const services = order.items.map(i => i.title).join(', ');
    const dateArr = order.items.map(i => i.appointmentDate || order.appointmentDate).filter(Boolean);
    const date = dateArr.length > 0 ? dateArr[0] : (order.appointmentDate || order.pickupDate || '');
    const timeArr = order.items.map(i => i.appointmentTime || order.appointmentTime).filter(Boolean);
    const uniqueTimes = Array.from(new Set(timeArr));
    const time = uniqueTimes.length > 0 ? uniqueTimes.join(' / ') : (order.appointmentTime || '');
    
    let template = '';
    if (type === 'today') {
      template = settings.reminderTemplateToday || `Olá {nome}! 🌸 Passando da {marca} para confirmar seu horário de hoje:

📝 Agendamento:
{detalhes}

Já estamos te esperando! Até já. ✨`;
    } else {
      template = settings.reminderTemplate48h || `Olá {nome}! 🌸 Tudo bem? 

Passando da {marca} para lembrar do seu agendamento daqui a 2 dias (dia {data}):

📝 Agendamento:
{detalhes}

Podemos confirmar sua vinda? ✨`;
    }

    const details = `Serviços: ${services}\nHorário: ${time}`;

    return template
      .replace(/{nome}/g, order.customerName)
      .replace(/{marca}/g, brand)
      .replace(/{data}/g, date)
      .replace(/{detalhes}/g, details);
  };

  const batchSummary = useMemo(() => {
    const summary: { [key: string]: number } = {};
    const sidesSummary: { [key: string]: number } = {};
    filteredOrders.forEach(order => {
      order.items.forEach(item => {
        summary[item.title] = (summary[item.title] || 0) + item.quantity;
        if (item.mealOptions?.sides) item.mealOptions.sides.forEach(side => sidesSummary[side.name] = (sidesSummary[side.name] || 0) + item.quantity);
      });
    });
    return { items: summary, sides: sidesSummary };
  }, [filteredOrders]);

  const currencySymbol = settings?.currency === 'USD' ? '$' : 'R$';

  if (!isLoggedIn) {
    return (
      <div className="flex-grow flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass p-8 rounded-3xl w-full max-w-md shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="h-32 w-32 flex items-center justify-center mb-4 rounded-full overflow-hidden border-2 border-white shadow-md bg-white">
              <img src={settings?.logo || DEFAULT_LOGO} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <h1 className="text-2xl font-serif font-bold opacity-90">Admin Panel - Easy Beauty</h1>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="password" placeholder="Access Password" className="w-full p-4 rounded-xl border border-gray-300 focus:ring-2 outline-none" value={password} onChange={e => setPassword(e.target.value)} />
            <button type="submit" className="w-full py-4 rounded-xl text-white font-bold text-lg shadow-lg" style={{ backgroundColor: settings?.primaryColor || '#865d39' }}>Login</button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-grow flex flex-col md:flex-row w-full overflow-x-hidden">
      <div className="w-full md:w-64 glass border-r border-white/20 p-4 md:p-6 flex flex-col gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-16 w-16 flex items-center justify-center rounded-full overflow-hidden border border-white/50 bg-white shadow-sm">
            <img src={settings?.logo || DEFAULT_LOGO} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <span className="font-serif font-bold text-lg opacity-90">{settings?.brandName || 'Easy Waxing'}</span>
        </div>
        <nav className="flex flex-col gap-2">
          {[
            { id: 'orders', icon: History, label: 'Appointments' },
            { id: 'customers', icon: Users, label: 'Customers' },
            { id: 'hair', icon: Scissors, label: settings.hairLabel || 'Hair', settingIcon: settings.hairIcon },
            { id: 'makeup', icon: Palette, label: settings.makeupLabel || 'Makeup', settingIcon: settings.makeupIcon },
            { id: 'nails', icon: Sparkles, label: settings.nailsLabel || 'Nails', settingIcon: settings.nailsIcon },
            { id: 'holidays', icon: Calendar, label: 'Holidays/Closed' },
            { id: 'seo', icon: Globe, label: 'SEO AI Assistant' },
            { id: 'settings', icon: SettingsIcon, label: 'Settings' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={cn("flex items-center gap-3 p-3 rounded-xl transition-all", activeTab === tab.id ? "text-white shadow-lg" : "hover:bg-white/30")} style={activeTab === tab.id ? { backgroundColor: settings?.primaryColor || '#865d39' } : {}}>
              {tab.settingIcon || (['hair', 'makeup', 'nails'].includes(tab.id) && settings.logo) ? (
                <div className={cn("rounded-full overflow-hidden border border-white/20 shrink-0 flex items-center justify-center bg-black/5", ['hair', 'makeup', 'nails'].includes(tab.id) ? "w-10 h-10" : "w-6 h-6")}>
                  <img src={tab.settingIcon || settings.logo} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <tab.icon size={20} className="shrink-0" />
              )}
              <span className="truncate">{tab.label}</span>
            </button>
          ))}
        </nav>
        <button onClick={() => { setIsLoggedIn(false); setIsAdmin(false); window.history.pushState({}, '', '/'); }} className="mt-auto flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 text-red-600 transition-all font-bold">
          <LogOut size={20} /> Logout
        </button>
      </div>

      <main className="flex-grow p-4 md:p-10 overflow-y-auto overflow-x-hidden min-w-0">
        {activeTab === 'settings' && (
          <div className="max-w-3xl space-y-8 pb-10">
            <h2 className="text-3xl font-serif font-bold">Settings</h2>
            <div className="glass p-6 rounded-2xl space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-white p-1 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      <img src={settings?.logo} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2">
                        <input type="file" id="logo-upload" accept="image/*" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, logo: b64}))} className="hidden" />
                        <label htmlFor="logo-upload" className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold cursor-pointer hover:bg-gray-50 text-black">Select Image</label>
                        <button 
                          onClick={() => setSettings({...settings, logo: DEFAULT_LOGO})}
                          className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold hover:bg-gray-50 text-black"
                        >
                          Reset to Default
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Primary Color</label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={settings?.primaryColor || '#865d39'} onChange={e => setSettings({...settings, primaryColor: e.target.value})} className="w-12 h-12 p-1 rounded-lg cursor-pointer border border-gray-200" />
                    <input type="text" className="flex-grow p-3 rounded-xl border border-gray-300 font-mono text-sm bg-white/50" value={settings?.primaryColor || ''} onChange={e => setSettings({...settings, primaryColor: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Glass Background Color</label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={settings?.glassColor || '#ffffff'} onChange={e => setSettings({...settings, glassColor: e.target.value})} className="w-12 h-12 p-1 rounded-lg cursor-pointer border border-gray-200" />
                    <input type="text" className="flex-grow p-3 rounded-xl border border-gray-300 font-mono text-sm bg-white/50" value={settings?.glassColor || ''} onChange={e => setSettings({...settings, glassColor: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Text Color</label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={settings?.textColor || '#000000'} onChange={e => setSettings({...settings, textColor: e.target.value})} className="w-12 h-12 p-1 rounded-lg cursor-pointer border border-gray-200" />
                    <input type="text" className="flex-grow p-3 rounded-xl border border-gray-300 font-mono text-sm bg-white/50" value={settings?.textColor || ''} onChange={e => setSettings({...settings, textColor: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="space-y-6 pt-6 border-t border-black/5">
                <div className="flex items-center gap-2 mb-2">
                  <Layers size={18} className="opacity-60" />
                  <h3 className="text-lg font-serif font-bold">Departments Personalization</h3>
                </div>
                <p className="text-xs opacity-50 -mt-4">Change names and icons on the client home screen.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { key: 'hair', defaultLabel: 'Hair', icon: Scissors },
                    { key: 'makeup', defaultLabel: 'Makeup', icon: Palette },
                    { key: 'nails', defaultLabel: 'Nails', icon: Sparkles }
                  ].map(dept => (
                    <div key={dept.key} className="space-y-4 p-4 glass rounded-2xl border border-white">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <dept.icon size={16} />
                          <span className="text-xs font-bold uppercase tracking-wider">{(settings as any)[`${dept.key}Label`] || dept.defaultLabel}</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="sr-only peer" 
                            checked={(settings as any)[`show${dept.key.charAt(0).toUpperCase() + dept.key.slice(1)}`] !== false}
                            onChange={e => setSettings({...settings, [`show${dept.key.charAt(0).toUpperCase() + dept.key.slice(1)}`]: e.target.checked})}
                          />
                          <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-600"></div>
                        </label>
                      </div>
                      
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-40 uppercase">Department Name</label>
                        <input 
                          type="text" 
                          className="w-full p-2 text-sm rounded-lg border border-gray-200" 
                          value={(settings as any)[`${dept.key}Label`] || dept.defaultLabel} 
                          onChange={e => setSettings({...settings, [`${dept.key}Label`]: e.target.value})} 
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-40 uppercase">Image/Icon</label>
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-12 rounded border bg-white overflow-hidden flex items-center justify-center">
                            <img 
                              src={(settings as any)[`${dept.key}Icon`] || settings.logo || `https://i.ibb.co/${dept.key === 'hair' ? 'C3yNR5zM/black-hair.png' : dept.key === 'makeup' ? 'Qg2PjTC/make.png' : 'Xx8KrB9k/unhas.png'}`} 
                              alt="Preview" 
                              className="w-full h-full object-cover" 
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <input type="file" id={`sett-${dept.key}-icon`} accept="image/*" className="hidden" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, [`${dept.key}Icon`]: b64}))} />
                          <label htmlFor={`sett-${dept.key}-icon`} className="px-3 py-1 bg-white border rounded text-[10px] font-bold hover:bg-gray-50 cursor-pointer">Change</label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Brand Name</label>
                  <textarea 
                    rows={2}
                    className="w-full p-3 rounded-xl border border-gray-300 resize-none" 
                    value={settings?.brandName || ''} 
                    onChange={e => handleBrandNameChange(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Slug (URL)</label>
                  <input type="text" className="w-full p-3 rounded-xl border border-gray-300" value={settings?.slug || ''} onChange={e => setSettings({...settings, slug: slugify(e.target.value)})} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid grid-cols-3 gap-2">
                <div className="space-y-2 col-span-1">
                  <label className="text-sm font-bold uppercase opacity-60">Country Code</label>
                  <select className="w-full p-3 rounded-xl border border-gray-300 bg-white" value={settings?.whatsappCountryCode || ''} onChange={e => {
                    const newDdi = e.target.value;
                    setSettings(prev => ({ ...prev, whatsappCountryCode: newDdi }));
                  }}>
                    <option value="+1">USA (+1)</option>
                    <option value="+55">BR (+55)</option>
                  </select>
                </div>
                <div className="space-y-2 col-span-2">
                  <label className="text-sm font-bold uppercase opacity-60">WhatsApp Number</label>
                  <input type="text" className="w-full p-3 rounded-xl border border-gray-300" value={settings?.whatsappNumber || ''} onChange={e => handleWhatsappChange(e.target.value)} />
                </div>
              </div>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-bold uppercase opacity-60">Slogan</label>
                <textarea rows={2} className="w-full p-3 rounded-xl border border-gray-300" value={settings?.slogan || ''} onChange={e => setSettings({...settings, slogan: e.target.value})} />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold uppercase opacity-60">Welcome Pop-up Slogan</label>
                <textarea 
                  rows={2} 
                  className="w-full p-3 rounded-xl border border-gray-300" 
                  value={settings?.welcomeSlogan || ''} 
                  placeholder="Welcome to your moment of care. Choose how you want to start:"
                  onChange={e => setSettings({...settings, welcomeSlogan: e.target.value})} 
                />
              </div>

              <div className="space-y-4">
                <label className="text-sm font-bold uppercase opacity-60">Slogans per Department</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold opacity-40 uppercase">{settings.hairLabel || 'CABELO'}</label>
                    <textarea rows={2} className="w-full p-3 rounded-xl border border-gray-300 text-xs" value={settings?.hairSlogan || 'Define your style'} onChange={e => setSettings({...settings, hairSlogan: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold opacity-40 uppercase">{settings.makeupLabel || 'MAQUIAGEM'}</label>
                    <textarea rows={2} className="w-full p-3 rounded-xl border border-gray-300 text-xs" value={settings?.makeupSlogan || 'Enhance your beauty'} onChange={e => setSettings({...settings, makeupSlogan: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold opacity-40 uppercase">{settings.nailsLabel || 'UNHAS'}</label>
                    <textarea rows={2} className="w-full p-3 rounded-xl border border-gray-300 text-xs" value={settings?.nailsSlogan || 'Perfect your touch'} onChange={e => setSettings({...settings, nailsSlogan: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">WhatsApp Message (Post Scheduling)</label>
                  <textarea rows={3} className="w-full p-3 rounded-xl border border-gray-300 text-sm" value={settings?.whatsappClosingMessage || ''} onChange={e => setSettings({...settings, whatsappClosingMessage: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">WhatsApp Message (Post Service)</label>
                  <textarea rows={3} className="w-full p-3 rounded-xl border border-gray-300 text-sm" value={settings?.whatsappPostAtendimentoMessage || ''} onChange={e => setSettings({...settings, whatsappPostAtendimentoMessage: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-black/5">
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase opacity-60">Info Block 1 (Checkout)</h3>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold opacity-40 uppercase">Title</label>
                    <input type="text" className="w-full p-3 rounded-xl border border-gray-300 text-sm" value={settings?.infoBlock1Title || ''} onChange={e => setSettings({...settings, infoBlock1Title: e.target.value})} placeholder="Ex: YOUR DATA IS SECURE" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold opacity-40 uppercase">Text</label>
                    <textarea rows={2} className="w-full p-3 rounded-xl border border-gray-300 text-sm" value={settings?.infoBlock1Text || ''} onChange={e => setSettings({...settings, infoBlock1Text: e.target.value})} placeholder="Ex: We use your information only for contact..." />
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase opacity-60">Info Block 2 (Checkout)</h3>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold opacity-40 uppercase">Title</label>
                    <input type="text" className="w-full p-3 rounded-xl border border-gray-300 text-sm" value={settings?.infoBlock2Title || ''} onChange={e => setSettings({...settings, infoBlock2Title: e.target.value})} placeholder="Ex: ALMOST THERE!" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold opacity-40 uppercase">Text</label>
                    <textarea rows={2} className="w-full p-3 rounded-xl border border-gray-300 text-sm" value={settings?.infoBlock2Text || ''} onChange={e => setSettings({...settings, infoBlock2Text: e.target.value})} placeholder="Ex: After filling out, our team will contact you..." />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-black/5">
                <h3 className="text-lg font-serif font-bold">Reminder Templates</h3>
                <p className="text-[10px] opacity-40 uppercase font-black">Use tags: {"{nome}"}, {"{marca}"}, {"{data}"}, {"{detalhes}"}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold uppercase opacity-60">Today's Reminder</label>
                    <textarea 
                      rows={5} 
                      className="w-full p-3 rounded-xl border border-gray-300 text-sm" 
                      value={settings?.reminderTemplateToday || ''} 
                      placeholder={`Ex: Hello {nome}! Confirming your appointment at {marca}.\n{detalhes}`}
                      onChange={e => setSettings({...settings, reminderTemplateToday: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold uppercase opacity-60">48h Reminder</label>
                    <textarea 
                      rows={5} 
                      className="w-full p-3 rounded-xl border border-gray-300 text-sm" 
                      value={settings?.reminderTemplate48h || ''} 
                      placeholder={`Ex: Hello {nome}! Just reminding you of your appointment on {data}.\n{detalhes}`}
                      onChange={e => setSettings({...settings, reminderTemplate48h: e.target.value})} 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold uppercase opacity-60">Background Image</label>
                <div className="flex items-center gap-4">
                  {settings?.backgroundImage && (
                    <div className="w-20 h-12 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      <img src={settings?.backgroundImage} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                  <input type="file" id="bg-upload" accept="image/*" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, backgroundImage: b64}))} className="hidden" />
                  <label htmlFor="bg-upload" className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold cursor-pointer hover:bg-gray-50 text-black">Select Image</label>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold uppercase opacity-60">Admin Password</label>
                <input type="text" className="w-full p-3 rounded-xl border border-gray-300" value={settings?.adminPassword || ''} onChange={e => setSettings({...settings, adminPassword: e.target.value})} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Zelle QR</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-white p-1 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      {settings?.zelleQR ? (
                        <img src={settings.zelleQR} alt="Zelle QR" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="text-[10px] text-center opacity-40">No QR</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input type="file" id="zelle-upload" accept="image/*" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, zelleQR: b64}))} className="hidden" />
                      <label htmlFor="zelle-upload" className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-gray-50 text-black">Select</label>
                      {settings?.zelleQR && (
                        <button onClick={() => setSettings({...settings, zelleQR: ''})} className="text-[10px] text-red-500 font-bold hover:underline">Remove</button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Venmo QR</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-white p-1 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      {settings?.venmoQR ? (
                        <img src={settings.venmoQR} alt="Venmo QR" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="text-[10px] text-center opacity-40">No QR</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input type="file" id="venmo-upload" accept="image/*" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, venmoQR: b64}))} className="hidden" />
                      <label htmlFor="venmo-upload" className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-gray-50 text-black">Select</label>
                      {settings?.venmoQR && (
                        <button onClick={() => setSettings({...settings, venmoQR: ''})} className="text-[10px] text-red-500 font-bold hover:underline">Remove</button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">PayPal QR</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-white p-1 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      {settings?.paypalQR ? (
                        <img src={settings.paypalQR} alt="PayPal QR" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="text-[10px] text-center opacity-40">No QR</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input type="file" id="paypal-upload" accept="image/*" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, paypalQR: b64}))} className="hidden" />
                      <label htmlFor="paypal-upload" className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-gray-50 text-black">Select</label>
                      {settings?.paypalQR && (
                        <button onClick={() => setSettings({...settings, paypalQR: ''})} className="text-[10px] text-red-500 font-bold hover:underline">Remove</button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Debit Card QR</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-white p-1 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      {settings?.debitCardQR ? (
                        <img src={settings.debitCardQR} alt="Debit Card QR" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="text-[10px] text-center opacity-40">No QR</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input type="file" id="debit-upload" accept="image/*" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, debitCardQR: b64}))} className="hidden" />
                      <label htmlFor="debit-upload" className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-gray-50 text-black">Select</label>
                      {settings?.debitCardQR && (
                        <button onClick={() => setSettings({...settings, debitCardQR: ''})} className="text-[10px] text-red-500 font-bold hover:underline">Remove</button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase opacity-60">Credit Card QR</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-white p-1 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      {settings?.creditCardQR ? (
                        <img src={settings.creditCardQR} alt="Credit Card QR" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="text-[10px] text-center opacity-40">No QR</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input type="file" id="credit-upload" accept="image/*" onChange={e => handleFileChange(e, (b64) => setSettings({...settings, creditCardQR: b64}))} className="hidden" />
                      <label htmlFor="credit-upload" className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-gray-50 text-black">Select</label>
                      {settings?.creditCardQR && (
                        <button onClick={() => setSettings({...settings, creditCardQR: ''})} className="text-[10px] text-red-500 font-bold hover:underline">Remove</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass rounded-3xl p-8 space-y-4">
                <h3 className="text-2xl font-serif font-medium">Application Link</h3>
                <div className="flex items-center gap-4">
                  <div className="flex-grow glass p-4 rounded-2xl font-mono text-sm break-all">{`${window.location.origin}/?slug=${settings?.slug || 'easy-beauty'}`}</div>
                  <button onClick={copyLink} className="font-bold text-sm">{copied ? 'COPIED!' : 'COPY'}</button>
                </div>
              </div>

              <button onClick={saveSettings} disabled={isSaving} className="flex items-center gap-2 px-8 py-3 rounded-xl text-white font-bold shadow-lg disabled:opacity-50" style={{ backgroundColor: settings?.primaryColor || '#865d39' }}>
                {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} Save Settings
              </button>
            </div>
          </div>
        )}
        {(activeTab === 'hair' || activeTab === 'makeup' || activeTab === 'nails') && (
          <div className="space-y-12">
            {!deptLoggedIn[activeTab as 'hair' | 'makeup' | 'nails'] ? (
              <DeptLogin 
                dept={activeTab as 'hair' | 'makeup' | 'nails'} 
                settings={settings}
                password={deptPasswords[activeTab as 'hair' | 'makeup' | 'nails']}
                onPasswordChange={(val) => setDeptPasswords(prev => ({ ...prev, [activeTab]: val }))}
                onLogin={() => handleDeptLogin(activeTab as 'hair' | 'makeup' | 'nails')}
              />
            ) : (
              <>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "rounded-2xl shadow-lg w-16 h-16 flex items-center justify-center overflow-hidden",
                    !(settings.hairIcon || settings.makeupIcon || settings.nailsIcon || settings.logo) ? "p-3 bg-black text-white" : "border-2 border-white"
                  )}>
                    {activeTab === 'hair' ? (
                      settings.hairIcon || settings.logo ? <img src={settings.hairIcon || settings.logo} className="w-full h-full object-cover" /> : <Scissors size={32} />
                    ) : activeTab === 'makeup' ? (
                      settings.makeupIcon || settings.logo ? <img src={settings.makeupIcon || settings.logo} className="w-full h-full object-cover" /> : <Palette size={32} />
                    ) : (
                      settings.nailsIcon || settings.logo ? <img src={settings.nailsIcon || settings.logo} className="w-full h-full object-cover" /> : <Sparkles size={32} />
                    )}
                  </div>
                  <div>
                    <h2 className="text-3xl font-serif font-bold uppercase">
                      {activeTab === 'hair' ? (settings.hairLabel || 'Hair') : activeTab === 'makeup' ? (settings.makeupLabel || 'Makeup') : (settings.nailsLabel || 'Nails')}
                    </h2>
                    <p className="text-sm opacity-60">Manage schedules and catalog for this section.</p>
                  </div>
                </div>
                  
                  <div className="w-full sm:w-auto glass p-4 rounded-2xl border-2 flex flex-col sm:flex-row items-center gap-3" style={{ borderColor: settings.primaryColor + '20' }}>
                    <div className="text-center sm:text-left">
                      <h4 className="text-xs font-bold uppercase opacity-40">Section Password</h4>
                      <p className="text-[10px] opacity-60">Restricted access to this tab</p>
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="password" 
                        placeholder="New password" 
                        className="w-24 p-2 rounded-lg border text-xs"
                        value={(activeTab === 'hair' ? settings.hairPassword : activeTab === 'makeup' ? settings.makeupPassword : settings.nailsPassword) || ''}
                        onChange={(e) => {
                          const key = activeTab === 'hair' ? 'hairPassword' : activeTab === 'makeup' ? 'makeupPassword' : 'nailsPassword';
                          setSettings({ ...settings, [key]: e.target.value });
                        }}
                      />
                      <button onClick={saveSettings} className="px-3 py-2 bg-black text-white rounded-lg text-[10px] font-bold uppercase tracking-wider">SAVE</button>
                      <button onClick={() => setDeptLoggedIn(prev => ({ ...prev, [activeTab]: false }))} className="px-3 py-2 bg-gray-100 rounded-lg text-[10px] font-bold text-black uppercase tracking-wider">LOGOUT</button>
                    </div>
                  </div>
                </div>

                {/* Horários do Setor */}
            <div className="glass p-8 rounded-3xl space-y-6">
              <h3 className="text-xl font-serif font-bold flex items-center gap-2"><Calendar size={20} /> Working Hours</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const).map(day => {
                  const dayLabels: { [key: string]: string } = {
                    monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
                    thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday'
                  };
                  
                  const hoursKey = activeTab === 'hair' ? 'hairWorkingHours' : activeTab === 'makeup' ? 'makeupWorkingHours' : 'nailsWorkingHours';
                  const schedule = settings[hoursKey]?.[day] || { isOpen: true, start: '09:00', end: '18:00' };

                  return (
                    <div key={day} className="p-4 rounded-2xl bg-white/40 border border-white/50 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm">{dayLabels[day]}</span>
                        <button 
                          onClick={() => {
                            const newHours = { ...(settings[hoursKey] || {}) };
                            newHours[day] = { ...schedule, isOpen: !schedule.isOpen };
                            setSettings({ ...settings, [hoursKey]: newHours as any });
                          }}
                          className={cn(
                            "px-2 py-1 rounded-lg text-[10px] font-bold",
                            schedule.isOpen ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                          )}
                        >
                          {schedule.isOpen ? 'OPEN' : 'CLOSED'}
                        </button>
                      </div>
                      {schedule.isOpen && (
                        <div className="flex items-center gap-2">
                          <input type="time" className="flex-1 p-2 rounded-lg border text-xs" value={schedule.start} onChange={e => {
                            const newHours = { ...(settings[hoursKey] || {}) };
                            newHours[day] = { ...schedule, start: e.target.value };
                            setSettings({ ...settings, [hoursKey]: newHours as any });
                          }} />
                          <span className="opacity-40 text-[10px]">to</span>
                          <input type="time" className="flex-1 p-2 rounded-lg border text-xs" value={schedule.end} onChange={e => {
                            const newHours = { ...(settings[hoursKey] || {}) };
                            newHours[day] = { ...schedule, end: e.target.value };
                            setSettings({ ...settings, [hoursKey]: newHours as any });
                          }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <button onClick={saveSettings} disabled={isSaving} className="px-6 py-2 rounded-xl text-white font-bold text-sm shadow-md" style={{ backgroundColor: settings.primaryColor }}>
                Save Hours
              </button>
            </div>

            {/* Department Category Management */}
            <div className="space-y-6">
              <h3 className="text-xl font-serif font-bold flex items-center gap-2">
                <Layers size={20} /> Manage Categories for {activeTab === 'hair' ? (settings.hairLabel || 'Hair') : activeTab === 'makeup' ? (settings.makeupLabel || 'Makeup') : (settings.nailsLabel || 'Nails')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <form 
                  onSubmit={(e) => handleAddCategory(e, activeTab as 'hair' | 'makeup' | 'nails')} 
                  className="glass p-6 rounded-2xl flex flex-col gap-4"
                >
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="New Category..." 
                      className="flex-grow p-3 rounded-xl border text-sm" 
                      value={newCategory.title} 
                      onChange={e => setNewCategory({...newCategory, title: e.target.value})} 
                    />
                    <button type="submit" className="px-5 py-3 rounded-xl text-white font-bold shadow-lg flex items-center justify-center transition-all hover:scale-105" style={{ backgroundColor: settings?.primaryColor || '#865d39' }}>
                      {isEditingCategory ? <Save size={18} /> : <Plus size={18} />}
                    </button>
                    {isEditingCategory && (
                      <button type="button" onClick={() => { setIsEditingCategory(null); setNewCategory({title: '', order: 0}); }} className="p-3 bg-white border text-black rounded-xl">
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] opacity-50 px-2 italic">* Add categories to organize your services (ex: Cuts, Colors, etc)</p>
                </form>

                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                  {categories.filter(c => c.department === activeTab).length === 0 ? (
                    <div className="h-full flex items-center justify-center border-2 border-dashed border-black/5 rounded-2xl p-8 text-center">
                      <p className="text-xs opacity-40">No categories created for this department.</p>
                    </div>
                  ) : (
                    categories.filter(c => c.department === activeTab).map((cat, idx) => (
                      <div key={cat.id} className="bg-white/60 backdrop-blur-sm p-3 rounded-xl flex items-center justify-between border border-white/50 shadow-sm">
                        <span className="font-bold text-sm">{cat.title}</span>
                        <div className="flex gap-1">
                          <button onClick={() => { setIsEditingCategory(cat); setNewCategory(cat); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit2 size={16} /></button>
                          <button onClick={() => deleteCategory(cat.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Department Catalog */}
            <div className="space-y-8">
              <h3 className="text-xl font-serif font-bold flex items-center gap-2"><Package size={20} /> Department Services</h3>
              <form onSubmit={handleAddProduct} className="glass p-4 sm:p-8 rounded-2xl space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <input type="text" placeholder="Service Title" className="w-full p-3 rounded-xl border border-gray-300" value={newProduct.title} onChange={e => setNewProduct({...newProduct, title: e.target.value})} />
                    <textarea placeholder="Short description..." className="w-full p-3 rounded-xl border border-gray-300" rows={3} value={newProduct.description || ''} onChange={e => setNewProduct({...newProduct, description: e.target.value})} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-40 uppercase ml-2">Base Price</label>
                        <input 
                          type="text" 
                          placeholder="Price" 
                          className={cn("w-full p-3 rounded-xl border border-gray-300", newProduct.priceType === 'consult' && "opacity-50 pointer-events-none bg-gray-100")} 
                          value={priceInput} 
                          onChange={e => handlePriceChange(e.target.value)} 
                          disabled={newProduct.priceType === 'consult'}
                        />
                        <div className="flex gap-4 mt-2 px-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={newProduct.priceType === 'starting'} 
                              onChange={e => setNewProduct({...newProduct, priceType: e.target.checked ? 'starting' : 'fixed'})}
                            />
                            <span className="text-[10px] font-bold opacity-60 uppercase">Starting at</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={newProduct.priceType === 'consult'} 
                              onChange={e => {
                                if (e.target.checked) {
                                  setNewProduct({...newProduct, priceType: 'consult', price: 0});
                                  setPriceInput('0.00');
                                } else {
                                  setNewProduct({...newProduct, priceType: 'fixed'});
                                }
                              }}
                            />
                            <span className="text-[10px] font-bold opacity-60 uppercase">Call for Consultation</span>
                          </label>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold opacity-40 uppercase ml-2">Duration</label>
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <label className="text-[8px] opacity-40 uppercase ml-1">Hours</label>
                            <input type="number" placeholder="Hrs" className="w-full p-3 rounded-xl border border-gray-300" value={durationHours} onChange={e => setDurationHours(e.target.value)} />
                          </div>
                          <div className="flex-1">
                            <label className="text-[8px] opacity-40 uppercase ml-1">Minutes</label>
                            <input type="number" placeholder="Min" className="w-full p-3 rounded-xl border border-gray-300" value={durationMinutes} onChange={e => setDurationMinutes(e.target.value)} />
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4 pt-4 border-t">
                      <div className="flex justify-between items-center">
                        <h4 className="text-sm font-bold opacity-60 uppercase">Variations (ex: Hair Length)</h4>
                        <button type="button" onClick={() => {
                            const v = newProduct.variations || [];
                            setNewProduct({...newProduct, variations: [...v, { name: '', price: 0, duration: 0 }]});
                          }} className="text-xs font-bold flex items-center gap-1 text-blue-600">
                          <Plus size={14} /> ADD VARIATION
                        </button>
                      </div>
                      <div className="space-y-2">
                        {newProduct.variations?.map((v, i) => (
                          <div key={i} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end bg-black/5 p-3 rounded-xl">
                            <div className="sm:col-span-2">
                              <label className="text-[10px] font-bold">Option Name</label>
                              <input type="text" className="w-full p-2 text-xs rounded-lg border" value={v.name} onChange={e => {
                                const newV = [...(newProduct.variations || [])];
                                newV[i].name = e.target.value;
                                setNewProduct({...newProduct, variations: newV});
                              }} />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold">+$</label>
                              <input type="number" className="w-full p-2 text-xs rounded-lg border" value={v.price} onChange={e => {
                                const newV = [...(newProduct.variations || [])];
                                newV[i].price = parseFloat(e.target.value) || 0;
                                setNewProduct({...newProduct, variations: newV});
                              }} />
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex-grow">
                                <label className="text-[10px] font-bold">+Minutes</label>
                                <input type="number" className="w-full p-2 text-xs rounded-lg border" value={v.duration} onChange={e => {
                                  const newV = [...(newProduct.variations || [])];
                                  newV[i].duration = parseInt(e.target.value) || 0;
                                  setNewProduct({...newProduct, variations: newV});
                                }} />
                              </div>
                              <button type="button" onClick={() => setNewProduct({...newProduct, variations: newProduct.variations?.filter((_, idx) => idx !== i)})} className="p-2 text-red-500 rounded-lg hover:bg-red-50">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <select className="w-full p-3 rounded-xl border border-gray-300 bg-white" value={newProduct.categoryId} onChange={e => setNewProduct({...newProduct, categoryId: e.target.value})}>
                      <option value="">Category...</option>
                      {categories.filter(cat => !cat.department || cat.department === activeTab).map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.title}</option>
                      ))}
                    </select>
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-24 rounded-xl bg-white border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                        {newProduct.image ? <img src={newProduct.image} className="w-full h-full object-cover" /> : <ImageIcon className="text-gray-300" size={32} />}
                      </div>
                      <div className="flex flex-col gap-2">
                        <input type="file" id="prod-img" accept="image/*" onChange={e => handleFileChange(e, (b64) => setNewProduct({...newProduct, image: b64}))} className="hidden" />
                        <label htmlFor="prod-img" className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold cursor-pointer text-black text-center shadow-sm">Choose Image</label>
                      </div>
                    </div>
                    {/* Reusing isMeal for customization options if user wants */}
                    <div className="flex items-center gap-3 bg-white/40 p-3 rounded-xl">
                      <input type="checkbox" checked={newProduct.isMeal} onChange={e => setNewProduct({...newProduct, isMeal: e.target.checked})} />
                      <span className="text-sm font-bold">Enable Complex Customization</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button type="submit" className="px-8 py-3 rounded-xl text-white font-bold shadow-lg" style={{ backgroundColor: settings.primaryColor }}>{isEditingProduct ? 'Save Changes' : 'Add to Catalog'}</button>
                  {isEditingProduct && <button type="button" onClick={() => setIsEditingProduct(null)} className="px-8 py-3 rounded-xl bg-white border border-gray-300 font-bold hover:bg-gray-50 text-black">Cancel</button>}
                </div>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.filter(p => !p.department || p.department === activeTab).map(product => (
                  <div key={product.id} className={cn("glass rounded-2xl overflow-hidden flex flex-col border", product.isActive === false ? "opacity-50 grayscale" : "border-white/20 shadow-sm")}>
                    <div className="h-48 relative">
                      <img src={product.image} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <div className="absolute top-3 right-3 flex gap-2">
                        <button onClick={() => toggleProductStatus(product)} className="p-2 bg-white/95 rounded-full shadow-sm text-green-600 transition-transform active:scale-90">
                          {product.isActive === false ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                        <button onClick={() => { 
                          setIsEditingProduct(product); 
                          setNewProduct({...product, gender: product.gender || 'feminino', priceType: product.priceType || 'fixed'}); 
                          setPriceInput(product.price.toString()); 
                          const h = Math.floor(product.duration / 60);
                          const m = product.duration % 60;
                          setDurationHours(h.toString());
                          setDurationMinutes(m.toString());
                        } } className="p-2 bg-white/95 rounded-full shadow-sm text-blue-600 transition-transform active:scale-90"><Edit2 size={18} /></button>
                        <button onClick={() => deleteProduct(product.id)} className="p-2 bg-white/95 rounded-full shadow-sm text-red-600 transition-transform active:scale-90"><Trash2 size={18} /></button>
                      </div>
                      {product.duration > 0 && (
                        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white px-2 py-1 rounded-lg text-[10px] font-bold">
                          {Math.floor(product.duration / 60) > 0 ? `${Math.floor(product.duration / 60)}h ` : ''}{product.duration % 60} min
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <h4 className="font-bold text-lg">{product.title}</h4>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-sm font-bold opacity-80">
                          {product.priceType === 'consult' ? 'Consultation' : 
                          `${product.priceType === 'starting' ? 'Starting at ' : ''}${currencySymbol} ${product.price.toFixed(2)}`}
                        </span>
                        {product.oldPrice && product.oldPrice > 0 && product.priceType !== 'consult' && <span className="text-[10px] line-through opacity-40">{currencySymbol} {product.oldPrice.toFixed(2)}</span>}
                      </div>
                      <div className="mt-3 pt-3 border-t border-black/5 flex justify-between items-center text-[10px] font-bold opacity-40 uppercase">
                        <span>{categories.find(c => c.id === product.categoryId)?.title || 'No Category'}</span>
                        <span>{product.gender}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            </>
            )}
          </div>
        )}

        {activeTab === 'holidays' && (
          <div className="max-w-3xl space-y-8">
            <div>
              <h2 className="text-3xl font-serif font-bold">Holidays and Closures</h2>
              <p className="text-sm opacity-60">Specific dates when specific departments or the entire salon will be closed.</p>
            </div>
            
            <div className="glass p-6 rounded-2xl space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold opacity-60">Select Date</label>
                  <input 
                    type="date" 
                    className="w-full p-3 rounded-xl border border-gray-300" 
                    value={newHolidayDate} 
                    onChange={e => setNewHolidayDate(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold opacity-60">Affected Departments</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'hair', label: 'Hair' },
                      { id: 'makeup', label: 'Makeup' },
                      { id: 'nails', label: 'Nails' }
                    ].map(dept => (
                      <button 
                        key={dept.id}
                        onClick={() => {
                          if (dept.id === 'all') {
                            setNewHolidayDepts(['all']);
                          } else {
                            const newDepts = newHolidayDepts.filter(d => d !== 'all');
                            if (newDepts.includes(dept.id as any)) {
                              setNewHolidayDepts(newDepts.filter(d => d !== dept.id));
                            } else {
                              setNewHolidayDepts([...newDepts, dept.id as any]);
                            }
                          }
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-xs font-bold border transition-all",
                          newHolidayDepts.includes(dept.id as any) 
                            ? "bg-black text-white border-black" 
                            : "bg-white text-black border-gray-200"
                        )}
                      >
                        {dept.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => {
                  if (!newHolidayDate || newHolidayDepts.length === 0) {
                    toast.error('Please fill the date and select at least one department');
                    return;
                  }
                  const hObj: Holiday = { date: newHolidayDate, departments: newHolidayDepts };
                  const currentHolidays = settings.holidays || [];
                  setSettings({...settings, holidays: [...currentHolidays, hObj]});
                  setNewHolidayDate('');
                  setNewHolidayDepts(['all']);
                  toast.success('Closure added!');
                }}
                className="w-full py-4 rounded-xl text-white font-bold shadow-lg" 
                style={{ backgroundColor: settings.primaryColor }}
              >
                Add Closure
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {settings.holidays?.map((h, idx) => {
                const isLegacy = typeof h === 'string';
                const date = isLegacy ? h : h.date;
                const depts = isLegacy ? ['all'] : h.departments;
                const deptLabels = { all: 'All', hair: 'Hair', makeup: 'Makeup', nails: 'Nails' };

                return (
                  <div key={idx} className="glass p-4 rounded-xl flex items-center justify-between border border-red-100 italic">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-3">
                        <Calendar size={16} className="text-red-500" />
                        <span className="font-bold text-sm">
                          {new Date(date + 'T12:00:00').toLocaleDateString('en-US')}
                        </span>
                      </div>
                      <div className="flex gap-1 ml-7">
                        {depts.map(d => (
                          <span key={d} className="px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold rounded-full border border-red-100">
                            {deptLabels[d as keyof typeof deptLabels]}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        setSettings({...settings, holidays: settings.holidays?.filter((_, i) => i !== idx)});
                        toast.success('Closure removed');
                      }}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
              {(!settings.holidays || settings.holidays.length === 0) && (
                <div className="col-span-full py-10 text-center opacity-40 italic">
                  No manual closures added.
                </div>
              )}
            </div>
            
            <div className="pt-6">
              <button onClick={saveSettings} className="px-8 py-3 rounded-xl text-white font-bold shadow-lg" style={{ backgroundColor: settings.primaryColor }}>
                Save Holiday Changes
              </button>
            </div>
          </div>
        )}

        {activeTab === 'seo' && (
          <div className="max-w-4xl space-y-8 pb-20">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-3xl font-serif font-bold flex items-center gap-2">
                  <SparklesAI className="text-pink-500" /> SEO & Marketing AI Assistant
                </h2>
                <p className="text-sm opacity-60">Use Artificial Intelligence to attract more customers through Google.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              <div className="space-y-6">
                <div className="glass p-6 rounded-3xl space-y-4 border-2" style={{ borderColor: settings.primaryColor + '20' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 rounded-lg bg-black text-white">
                      <Globe size={18} />
                    </div>
                    <h3 className="font-bold">What is your salon?</h3>
                  </div>
                  <p className="text-xs opacity-60 leading-relaxed">
                    Describe your business in detail. The more info you give (location, specialties, unique factors), the better the SEO report will be.
                  </p>
                  <textarea 
                    className="w-full p-4 rounded-xl border border-gray-200 bg-white/50 focus:bg-white transition-all outline-none min-h-[150px] text-sm"
                    placeholder="Ex: Beauty salon located in Miami, specialized in blonde highlights and laser hair removal. We have 10 years of experience and a luxurious environment..."
                    value={settings.businessDescription || ''}
                    onChange={(e) => setSettings({ ...settings, businessDescription: e.target.value })}
                  />
                  <button 
                    onClick={generateSEO}
                    disabled={isGeneratingSEO}
                    className="w-full py-4 rounded-xl text-white font-bold flex items-center justify-center gap-2 shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    {isGeneratingSEO ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Generating Smart Report...
                      </>
                    ) : (
                      <>
                        <SparklesAI size={18} />
                        Generate AI SEO Strategy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-6 max-h-[80vh] overflow-y-auto pr-2 custom-scrollbar">
                {settings.seoHistory && settings.seoHistory.length > 0 ? (
                  settings.seoHistory.map((report, idx) => (
                    <motion.div 
                      key={report.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="glass p-8 rounded-3xl border border-white/40 shadow-xl overflow-hidden relative group"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="text-[10px] font-bold opacity-30 uppercase tracking-widest bg-black/5 px-2 py-1 rounded">
                          Generated on: {report.date}
                        </div>
                        <button 
                          onClick={() => deleteSEOReport(report.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete report"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      
                      <div className="markdown-body text-sm">
                        <ReactMarkdown>{report.analysis}</ReactMarkdown>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-black/5 rounded-3xl text-center p-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                      <SparklesAI size={32} className="text-gray-300" />
                    </div>
                    <p className="text-sm font-bold opacity-40">No reports saved.</p>
                    <p className="text-[10px] opacity-30 mt-1">Fill in the description on the left and click generate.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="max-w-2xl space-y-8">
            <h2 className="text-3xl font-serif font-bold">Categories</h2>
            <form onSubmit={handleAddCategory} className="glass p-6 rounded-2xl flex flex-col sm:flex-row gap-4">
              <input type="text" placeholder="Category Name" className="flex-grow p-3 rounded-xl border" value={newCategory.title} onChange={e => setNewCategory({...newCategory, title: e.target.value})} />
              <select 
                className="p-3 rounded-xl border bg-white" 
                value={newCategory.department || ''} 
                onChange={e => setNewCategory({...newCategory, department: e.target.value as any || undefined})}
              >
                <option value="">Section (Optional)</option>
                <option value="hair">Hair</option>
                <option value="makeup">Makeup</option>
                <option value="nails">Nails</option>
              </select>
              <button type="submit" className="px-6 py-3 rounded-xl text-white font-bold shadow-lg flex items-center justify-center" style={{ backgroundColor: settings?.primaryColor || '#865d39' }}>{isEditingCategory ? <Save /> : <Plus />}</button>
            </form>
            <div className="space-y-3">
              {categories.map((cat, idx) => (
                <div key={cat.id} className="glass p-4 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                      <button onClick={() => moveCategory(cat.id, 'up')} disabled={idx === 0} className="p-1 disabled:opacity-20"><ArrowUp size={14} /></button>
                      <button onClick={() => moveCategory(cat.id, 'down')} disabled={idx === categories.length - 1} className="p-1 disabled:opacity-20"><ArrowDown size={14} /></button>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold">{cat.title}</span>
                      {cat.department && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-black/5 w-fit uppercase opacity-50">
                          {cat.department === 'hair' ? 'Hair' : cat.department === 'makeup' ? 'Makeup' : 'Nails'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setIsEditingCategory(cat); setNewCategory(cat); }} className="p-2 text-blue-600"><Edit2 size={18} /></button>
                    <button onClick={() => deleteCategory(cat.id)} className="p-2 text-red-600"><Trash2 size={18} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-3xl font-serif font-bold">Customers</h2>
              <button 
                onClick={() => setShowBirthdaysOnly(!showBirthdaysOnly)} 
                className={cn(
                  "px-4 py-2 rounded-xl font-bold text-sm w-full sm:w-auto flex items-center justify-center gap-2", 
                  showBirthdaysOnly ? "bg-pink-500 text-white" : "bg-white border text-black"
                )}
              >
                <Cake size={16} /> Birthdays
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-grow relative">
                <input 
                  type="text" 
                  placeholder="Search customer..." 
                  className="w-full p-3 pl-10 rounded-xl border" 
                  value={customerSearch} 
                  onChange={e => setCustomerSearch(e.target.value)} 
                />
                <Users size={18} className="absolute left-3 top-3.5 opacity-30" />
              </div>
              <div className="flex bg-white rounded-xl border p-1 overflow-x-auto gap-1">
                {(['all', 'hair', 'makeup', 'nails'] as const).map(dept => (
                  <button 
                    key={dept} 
                    onClick={() => {
                      if (dept === 'all') {
                        setCustomerDeptFilter('all');
                      } else if (!deptLoggedIn[dept]) {
                        setCustomerDeptToLogin(dept);
                      } else {
                        setCustomerDeptFilter(dept);
                      }
                    }} 
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap uppercase tracking-wider",
                      customerDeptFilter === dept ? "bg-black text-white" : "hover:bg-gray-100"
                    )}
                  >
                    {dept === 'all' ? 'All' : dept === 'hair' ? (settings.hairLabel || 'Hair') : dept === 'makeup' ? (settings.makeupLabel || 'Makeup') : (settings.nailsLabel || 'Nails')}
                  </button>
                ))}
              </div>
            </div>

            {customerDeptToLogin && (
              <div className="py-8 glass rounded-3xl border border-white/20 p-8 max-w-md mx-auto text-center">
                <DeptLogin 
                  dept={customerDeptToLogin}
                  settings={settings}
                  password={deptPasswords[customerDeptToLogin]}
                  onPasswordChange={(val) => setDeptPasswords(prev => ({ ...prev, [customerDeptToLogin]: val }))}
                  onLogin={() => {
                    handleDeptLogin(customerDeptToLogin);
                    setCustomerDeptFilter(customerDeptToLogin);
                    setCustomerDeptToLogin(null);
                  }}
                />
                <button 
                  onClick={() => setCustomerDeptToLogin(null)}
                  className="mt-4 text-xs font-bold opacity-40 hover:opacity-100 uppercase tracking-widest"
                >
                  Cancel
                </button>
              </div>
            )}

            {!customerDeptToLogin && (
              <div className="space-y-2">
              {uniqueCustomers.filter(c => {
                const matchesSearch = c.name.toLowerCase().includes(customerSearch.toLowerCase()) || (c.phone && c.phone.includes(customerSearch));
                const matchesBirthday = showBirthdaysOnly ? isBirthdayThisWeek(c.birthday, c.orderLanguage) : true;
                const matchesDept = customerDeptFilter === 'all' || c.departments.has(customerDeptFilter);
                return matchesSearch && matchesBirthday && matchesDept;
              }).map((customer, idx) => {
                const customerId = customer.phone || customer.email || customer.name;
                const isExpanded = expandedCustomers.includes(customerId);
                const waNumber = customer.phone.replace(/\D/g, '');
                
                return (
                  <div 
                    key={idx} 
                    className="glass rounded-2xl overflow-hidden border border-white/20 transition-all hover:bg-white/50"
                  >
                    <div 
                      className="p-4 flex items-center justify-between cursor-pointer"
                      onClick={() => setExpandedCustomers(prev => isExpanded ? prev.filter(id => id !== customerId) : [...prev, customerId])}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-black/5 flex items-center justify-center text-lg font-bold">
                          {customer.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-bold text-sm">{customer.name}</h3>
                          <div className="flex items-center gap-2">
                            <p className="text-xs opacity-60">{customer.phone}</p>
                            <div className="flex gap-2">
                              <a 
                                href={`https://wa.me/${waNumber}`} 
                                target="_blank" 
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-green-600 hover:scale-110 transition-transform"
                                title="WhatsApp"
                              >
                                <MessageCircle size={14} fill="currentColor" className="text-white bg-green-500 rounded-full p-0.5" />
                              </a>
                              <a 
                                href={`sms:${customer.phone.startsWith('+') ? customer.phone : (settings.whatsappCountryCode || '+1') + customer.phone.replace(/\D/g, '')}`}
                                onClick={(e) => e.stopPropagation()}
                                className="text-blue-600 hover:scale-110 transition-transform"
                                title="SMS"
                              >
                                <MessageSquare size={14} fill="currentColor" className="text-white bg-blue-500 rounded-lg p-0.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="hidden sm:block text-[10px] bg-black/5 px-2 py-1 rounded-full font-bold opacity-60">
                          {customer.totalOrders} ORDERS
                        </div>
                        {isExpanded ? <ChevronUp size={18} className="opacity-40" /> : <ChevronDown size={18} className="opacity-40" />}
                      </div>
                    </div>
                    
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }} 
                          animate={{ height: 'auto', opacity: 1 }} 
                          exit={{ height: 0, opacity: 0 }}
                          className="px-4 pb-4 border-t border-black/5 pt-4 space-y-4"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1">
                              <p className="font-bold opacity-40 uppercase text-[10px]">E-mail</p>
                              <p>{customer.email || 'Not informed'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold opacity-40 uppercase text-[10px]">Instagram</p>
                              <p>{customer.instagram ? `@${customer.instagram}` : 'Not informed'}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold opacity-40 uppercase text-[10px]">Birthday</p>
                              <p className="flex items-center gap-1 text-pink-600 font-bold">
                                <Cake size={12} /> {customer.birthday || 'Not informed'}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold opacity-40 uppercase text-[10px]">Address</p>
                              <p>{customer.address || 'Not informed'}</p>
                            </div>
                          </div>
                          
                          <div className="flex gap-2 justify-end pt-2">
                            <button 
                              onClick={() => { setIsEditingCustomer(customer); setEditCustomerForm(customer); }} 
                              className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-bold flex items-center gap-2"
                            >
                              <Edit2 size={14} /> EDIT
                            </button>
                            <button 
                              onClick={() => { setConfirmModal({ isOpen: true, title: 'Delete Customer', message: `Delete ${customer.name} and their orders?`, onConfirm: () => deleteCustomer(customer) }); }} 
                              className="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-[10px] font-bold flex items-center gap-2"
                            >
                              <Trash2 size={14} /> DELETE
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-8">
            <h2 className="text-3xl font-serif font-bold">Appointments</h2>
            
            {!reminderMode && !deptLoggedIn.hair && !deptLoggedIn.makeup && !deptLoggedIn.nails && !orderDeptToLogin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl">
                <button 
                  onClick={() => setReminderMode('today')}
                  className="glass p-6 rounded-2xl flex items-center justify-between hover:scale-[1.02] transition-all border-l-4 group"
                  style={{ borderLeftColor: settings.primaryColor }}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="p-4 rounded-2xl transition-colors bg-white/50 border shadow-sm group-hover:bg-white"
                      style={{ color: settings.primaryColor }}
                    >
                      <MessageCircle size={24} />
                    </div>
                    <div className="text-left">
                      <span className="font-bold block text-lg">Today's Reminders</span>
                      <span className="text-[10px] opacity-40 uppercase font-extrabold tracking-widest">Confirm who's coming now</span>
                    </div>
                  </div>
                  <ChevronRight size={20} className="opacity-20 group-hover:opacity-40 transition-opacity" />
                </button>

                <button 
                  onClick={() => setReminderMode('48h')}
                  className="glass p-6 rounded-2xl flex items-center justify-between hover:scale-[1.02] transition-all border-l-4 group"
                  style={{ borderLeftColor: settings.primaryColor }}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="p-4 rounded-2xl transition-colors bg-white/50 border shadow-sm group-hover:bg-white"
                      style={{ color: settings.primaryColor }}
                    >
                      <Calendar size={24} />
                    </div>
                    <div className="text-left">
                      <span className="font-bold block text-lg">48h Reminders</span>
                      <span className="text-[10px] opacity-40 uppercase font-extrabold tracking-widest">Confirm for 2 days from now</span>
                    </div>
                  </div>
                  <ChevronRight size={20} className="opacity-20 group-hover:opacity-40 transition-opacity" />
                </button>
              </div>
            )}

            {reminderMode && (
              <div className="space-y-6">
                <div className="flex items-center justify-between bg-white/40 p-4 rounded-2xl border border-white/20">
                  <div>
                    <h3 className="text-xl font-bold font-serif flex items-center gap-2">
                       {reminderMode === 'today' ? <MessageCircle size={20} className="text-blue-500" /> : <Calendar size={20} className="text-purple-500" />}
                       {reminderMode === 'today' 
                         ? `Reminders for Today (${new Date().toLocaleDateString('en-US')})` 
                         : `Reminders for 48h from now (${(() => {
                             const d = new Date();
                             d.setDate(d.getDate() + 2);
                             return d.toLocaleDateString('en-US');
                           })()})`
                       }
                    </h3>
                    <p className="text-[10px] opacity-50 font-bold uppercase tracking-tighter">Click the button to open WhatsApp and send confirmation</p>
                  </div>
                  <button 
                    onClick={() => setReminderMode(null)}
                    className="flex items-center gap-2 text-xs font-bold bg-white text-black px-4 py-2 rounded-xl shadow-sm hover:shadow-md transition-all border"
                  >
                    <ArrowLeft size={16} /> BACK
                  </button>
                </div>
                
                <div className="space-y-4">
                  {reminderOrders.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {reminderOrders.map(order => (
                        <div key={order.id} className="glass p-6 rounded-3xl flex flex-col justify-between border-2 border-white/50 shadow-lg hover:bg-white/60 transition-all">
                          <div>
                            <div className="flex justify-between items-start mb-4">
                              <div>
                                <h4 className="font-bold text-xl">{order.customerName}</h4>
                                <p className="text-xs opacity-50 font-mono">{order.phone}</p>
                              </div>
                              <div className="px-3 py-1 bg-white/50 rounded-lg text-[10px] font-black uppercase tracking-widest border border-white/40">
                                {order.items[0]?.appointmentTime || order.appointmentTime}
                              </div>
                            </div>
                            
                            <div className="space-y-2 mb-6">
                               {order.items.map((item, idx) => (
                                 <div key={idx} className="flex items-center gap-2 text-xs bg-black/5 p-2 rounded-lg">
                                   <Sparkles size={12} className="shrink-0 opacity-40 lowercase" />
                                   <span className="font-medium">{item.title}</span>
                                   <span className="ml-auto opacity-40 font-bold">{item.appointmentTime || order.appointmentTime}</span>
                                 </div>
                               ))}
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-3">
                            <a 
                              href={`https://wa.me/${order.phone.replace(/\D/g, '')}?text=${encodeURIComponent(getReminderMessage(order, reminderMode))}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 px-6 py-4 bg-green-500 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 hover:bg-green-600 transition-all shadow-lg hover:shadow-green-200"
                            >
                              <MessageCircle size={18} fill="currentColor" /> WHATSAPP
                            </a>
                            <a 
                              href={`sms:${order.phone.startsWith('+') ? order.phone : '+1' + order.phone.replace(/\D/g, '')}?body=${encodeURIComponent(getReminderMessage(order, reminderMode))}`}
                              className="flex-1 px-6 py-4 bg-blue-500 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 hover:bg-blue-600 transition-all shadow-lg hover:shadow-blue-200"
                            >
                              <MessageSquare size={18} /> SMS
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-24 text-center bg-white/10 rounded-3xl border-2 border-dashed border-black/5">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <History size={32} className="text-gray-300" />
                      </div>
                      <p className="text-lg font-serif font-bold opacity-40">No appointments found</p>
                      <p className="text-xs opacity-30 mt-1">There are no customers scheduled for this period.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!reminderMode && !deptLoggedIn.hair && !deptLoggedIn.makeup && !deptLoggedIn.nails && !orderDeptToLogin ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-12">
                {[
                  { id: 'hair', label: settings.hairLabel || 'Hair', icon: Scissors, settingIcon: settings.hairIcon },
                  { id: 'makeup', label: settings.makeupLabel || 'Makeup', icon: Palette, settingIcon: settings.makeupIcon },
                  { id: 'nails', label: settings.nailsLabel || 'Nails', icon: Sparkles, settingIcon: settings.nailsIcon }
                ].map(dept => (
                  <button
                    key={dept.id}
                    onClick={() => setOrderDeptToLogin(dept.id as any)}
                    className="glass p-10 rounded-3xl flex flex-col items-center justify-center gap-4 hover:scale-105 transition-all shadow-xl border-2 border-transparent hover:border-black/10"
                  >
                    <div className="w-24 h-24 rounded-full text-white shadow-lg overflow-hidden flex items-center justify-center" style={{ backgroundColor: settings.primaryColor }}>
                      {dept.settingIcon || settings.logo ? (
                        <img src={dept.settingIcon || settings.logo} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <dept.icon size={48} />
                      )}
                    </div>
                    <span className="text-xl font-serif font-bold uppercase tracking-widest">{dept.label}</span>
                    <p className="text-[10px] opacity-40 font-bold">CLICK TO ACCESS</p>
                  </button>
                ))}
              </div>
            ) : orderDeptToLogin && !deptLoggedIn[orderDeptToLogin] ? (
              <div className="py-12">
                <div className="max-w-md mx-auto">
                  <DeptLogin 
                    dept={orderDeptToLogin}
                    settings={settings}
                    password={deptPasswords[orderDeptToLogin]}
                    onPasswordChange={(val) => setDeptPasswords(prev => ({ ...prev, [orderDeptToLogin]: val }))}
                    onLogin={() => handleDeptLogin(orderDeptToLogin)}
                  />
                  <button 
                    onClick={() => setOrderDeptToLogin(null)}
                    className="w-full mt-4 text-xs font-bold opacity-40 hover:opacity-100"
                  >
                    BACK TO SECTION SELECTION
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-black text-white rounded-xl w-10 h-10 flex items-center justify-center overflow-hidden">
                      {deptLoggedIn.hair ? (
                        settings.hairIcon || settings.logo ? <img src={settings.hairIcon || settings.logo} className="w-full h-full object-cover" /> : <Scissors size={24} />
                      ) : deptLoggedIn.makeup ? (
                        settings.makeupIcon || settings.logo ? <img src={settings.makeupIcon || settings.logo} className="w-full h-full object-cover" /> : <Palette size={24} />
                      ) : (
                        settings.nailsIcon || settings.logo ? <img src={settings.nailsIcon || settings.logo} className="w-full h-full object-cover" /> : <Sparkles size={24} />
                      )}
                    </div>
                    <h3 className="text-xl font-serif font-bold uppercase tracking-tighter">
                      {deptLoggedIn.hair ? (settings.hairLabel || 'Hair') : deptLoggedIn.makeup ? (settings.makeupLabel || 'Makeup') : (settings.nailsLabel || 'Nails')}
                    </h3>
                    <button 
                      onClick={() => {
                        setDeptLoggedIn({ hair: false, makeup: false, nails: false });
                        setOrderDeptToLogin(null);
                      }}
                      className="text-[10px] font-bold opacity-40 hover:opacity-100 underline decoration-dotted"
                    >
                      SWITCH SECTION
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full lg:w-auto">
                    <div className="flex bg-white rounded-xl border p-1 w-full sm:w-auto overflow-x-auto">
                      <button onClick={() => setStatusFilter('pending')} className={cn("flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap", statusFilter === 'pending' ? "bg-black text-white" : "hover:bg-gray-100 text-black")}>Pending</button>
                      <button onClick={() => setStatusFilter('completed')} className={cn("flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap", statusFilter === 'completed' ? "bg-black text-white" : "hover:bg-gray-100 text-black")}>Completed</button>
                      <button onClick={() => setStatusFilter('all')} className={cn("flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap", statusFilter === 'all' ? "bg-black text-white" : "hover:bg-gray-100 text-black")}>All</button>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {filteredOrders.filter(o => o.items.some(i => i.department === (deptLoggedIn.hair ? 'hair' : deptLoggedIn.makeup ? 'makeup' : 'nails'))).map(order => (
                    <div key={order.id} className="glass p-6 rounded-2xl space-y-4 border border-white/20">
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-xl font-bold">{order.customerName}</h3>
                            {isBirthdayThisWeek(order.birthday, order.orderLanguage) && <span className="bg-pink-100 text-pink-600 text-[10px] px-2 py-0.5 rounded-full font-bold">Birthday!</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm opacity-60 font-mono italic">{order.phone}</p>
                            <div className="flex gap-2">
                              <a 
                                href={`https://wa.me/${order.phone.replace(/\D/g, '')}`} 
                                target="_blank" 
                                rel="noreferrer"
                                className="text-green-600 hover:scale-110 transition-transform"
                                title="WhatsApp"
                              >
                                <MessageCircle size={14} fill="currentColor" className="text-white bg-green-500 rounded-full p-0.5" />
                              </a>
                              <a 
                                href={`sms:${order.phone.startsWith('+') ? order.phone : (settings.whatsappCountryCode || '+1') + order.phone.replace(/\D/g, '')}`}
                                className="text-blue-600 hover:scale-110 transition-transform"
                                title="SMS"
                              >
                                <MessageSquare size={14} fill="currentColor" className="text-white bg-blue-500 rounded-lg p-0.5" />
                              </a>
                            </div>
                          </div>
                          <p className="text-xs font-bold uppercase tracking-tighter" style={{ color: settings.primaryColor }}>{order.appointmentDate || order.pickupDate || 'N/A'} {order.appointmentTime || ''}</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                          <div className="grid grid-cols-2 sm:flex gap-2">
                            <button 
                              onClick={() => {
                                setIsOpeningGap(order);
                                setGapInput({ start: '', end: '' });
                              }}
                              className="px-3 py-2 bg-white border rounded-xl text-xs font-bold text-black flex items-center justify-center gap-2 hover:bg-gray-50"
                            >
                              <Calendar size={14} /> Open Slot
                            </button>
                            {order.status === 'pending' && (
                              <button onClick={() => setIsAttendingOrder(order)} className="px-4 py-2 bg-black text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-black/80 transition-all font-sans">
                                FINALIZE SERVICE
                              </button>
                            )}
                          </div>
                          <div className="flex gap-2 justify-center">
                            <button onClick={() => printOrder(order)} className="p-3 bg-white border text-black rounded-xl flex-1 sm:flex-none flex justify-center hover:bg-gray-50"><Printer size={20} /></button>
                            <button onClick={() => { setIsEditingOrder(order); setEditOrderForm(order); }} className="p-3 bg-white border text-blue-600 rounded-xl flex-1 sm:flex-none flex justify-center hover:bg-gray-50"><Edit2 size={20} /></button>
                            <button onClick={() => deleteOrder(order.id)} className="p-3 bg-white border text-red-600 rounded-xl flex-1 sm:flex-none flex justify-center hover:bg-gray-50"><Trash2 size={20} /></button>
                            <button onClick={() => toggleOrder(order.id)} className="p-3 bg-white border text-black rounded-xl flex-1 sm:flex-none flex justify-center hover:bg-gray-50">{expandedOrders.includes(order.id) ? <ChevronUp size={20} /> : <ChevronDown size={20} />}</button>
                          </div>
                        </div>
                      </div>
                      <AnimatePresence>
                        {expandedOrders.includes(order.id) && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="p-4 bg-white/30 rounded-xl space-y-3 overflow-hidden">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between border-b border-black/5 pb-2 text-sm">
                                <div>
                                  <div className="font-bold">{item.quantity}x {item.title}</div>
                                </div>
                                <span className="font-bold font-mono opacity-70">{currencySymbol} {(item.price * item.quantity).toFixed(2)}</span>
                              </div>
                            ))}
                            <div className="text-right font-black text-xl underline decoration-double">Total: {currencySymbol} {order.total.toFixed(2)}</div>
                            
                            {order.status === 'completed' && (
                              <div className="p-4 bg-green-50 rounded-2xl space-y-2 border border-green-100">
                                <div className="flex justify-between items-center text-sm">
                                  <span className="font-bold text-green-700">Payment Method:</span>
                                  <span className="font-mono bg-green-200 px-2 py-0.5 rounded text-green-900 border border-green-300">{order.paymentMethod || 'Not informed'}</span>
                                </div>
                                {(order.tip || 0) > 0 && (
                                  <div className="flex justify-between text-sm">
                                    <span className="opacity-70">Tip (+):</span>
                                    <span className="font-bold">{currencySymbol} {order.tip.toFixed(2)}</span>
                                  </div>
                                )}
                                {(order.discount || 0) > 0 && (
                                  <div className="flex justify-between text-sm text-red-600">
                                    <span>Discount (-):</span>
                                    <span>-{currencySymbol} {order.discount.toFixed(2)}</span>
                                  </div>
                                )}
                                {(order.giftCard || 0) > 0 && (
                                  <div className="flex justify-between text-sm text-red-600">
                                    <span>Gift Card (-):</span>
                                    <span>-{currencySymbol} {order.giftCard.toFixed(2)}</span>
                                  </div>
                                )}
                                {(order.voucher || 0) > 0 && (
                                  <div className="flex justify-between text-sm text-red-600">
                                    <span>Voucher (-):</span>
                                    <span>-{currencySymbol} {order.voucher.toFixed(2)}</span>
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="grid grid-cols-2 gap-4 text-[10px] mt-4 font-bold opacity-40 uppercase">
                              <div>Observations</div>
                            </div>
                            <div className="p-3 bg-white/50 rounded-xl italic text-sm">{order.observation || '-'}</div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                  {filteredOrders.filter(o => o.items.some(i => i.department === (deptLoggedIn.hair ? 'hair' : deptLoggedIn.makeup ? 'makeup' : 'nails'))).length === 0 && (
                    <div className="py-20 text-center opacity-40 italic">No appointments found for this section in the selected period.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <AnimatePresence>
        {isEditingCustomer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="glass p-8 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-6">
              <div className="flex justify-between items-center">
                <button 
                  onClick={() => setIsEditingCustomer(null)}
                  className="px-4 py-2 bg-black text-white rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-black/80 transition-all"
                >
                  <Users size={14} /> ALL CUSTOMERS
                </button>
                <button onClick={() => setIsEditingCustomer(null)} className="p-2 hover:bg-black/5 rounded-full"><X size={20} /></button>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-black/5 flex items-center justify-center text-2xl font-bold">
                    {editCustomerForm.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">{editCustomerForm.name}</h3>
                    <p className="opacity-60">{editCustomerForm.phone}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase opacity-40">Name</label>
                    <input type="text" className="w-full p-3 rounded-xl border" value={editCustomerForm.name} onChange={e => setEditCustomerForm({...editCustomerForm, name: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase opacity-40">WhatsApp</label>
                    <input type="text" className="w-full p-3 rounded-xl border" value={editCustomerForm.phone} onChange={e => setEditCustomerForm({...editCustomerForm, phone: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase opacity-40">Instagram</label>
                    <input type="text" className="w-full p-3 rounded-xl border" value={editCustomerForm.instagram || ''} onChange={e => setEditCustomerForm({...editCustomerForm, instagram: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase opacity-40">Birthday</label>
                    <input type="text" className="w-full p-3 rounded-xl border" value={editCustomerForm.birthday} onChange={e => setEditCustomerForm({...editCustomerForm, birthday: e.target.value})} />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase opacity-40">Email</label>
                    <input type="text" className="w-full p-3 rounded-xl border" value={editCustomerForm.email || ''} onChange={e => setEditCustomerForm({...editCustomerForm, email: e.target.value})} />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase opacity-40">Address</label>
                    <textarea className="w-full p-3 rounded-xl border" rows={2} value={editCustomerForm.address || ''} onChange={e => setEditCustomerForm({...editCustomerForm, address: e.target.value})} />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-bold flex items-center gap-2">
                    <FlaskConical size={18} /> Formula History & Notes
                  </h4>
                  
                  {customerDeptFilter === 'all' ? (
                    <div className="p-8 bg-black/5 border-2 border-dashed rounded-3xl text-center space-y-2">
                       <Lock size={24} className="mx-auto opacity-20" />
                       <p className="text-xs font-bold opacity-40 uppercase tracking-widest">Details Locked</p>
                       <p className="text-[10px] opacity-30 italic leading-relaxed">
                         To view or edit technical formulas and chemical records, please select a specific department 
                         ({settings.hairLabel || 'Hair'}, {settings.makeupLabel || 'Makeup'}, or {settings.nailsLabel || 'Nails'}) 
                         and use your secure password.
                       </p>
                    </div>
                  ) : (
                    <>
                      <div className="bg-black/5 p-4 rounded-2xl space-y-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase opacity-40">New Formula/Note ({customerDeptFilter.toUpperCase()})</label>
                          <textarea 
                            className="w-full p-3 rounded-xl border bg-white" 
                            rows={3} 
                            placeholder="Ex: Toner 7.1 + 8.13 in equal parts..."
                            value={newFormula}
                            onChange={e => setNewFormula(e.target.value)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase opacity-40">Photos (URLs)</label>
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              placeholder="Paste image link here..." 
                              className="flex-grow p-2 rounded-xl border bg-white text-xs"
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const val = (e.target as HTMLInputElement).value;
                                  if (val) {
                                    setFormulaPhotos([...formulaPhotos, val]);
                                    (e.target as HTMLInputElement).value = '';
                                  }
                                }
                              }}
                            />
                          </div>
                          {formulaPhotos.length > 0 && (
                            <div className="flex gap-2 flex-wrap mt-2">
                              {formulaPhotos.map((photo, i) => (
                                <div key={i} className="relative w-12 h-12 rounded-lg overflow-hidden border">
                                  <img src={photo} alt="" className="w-full h-full object-cover" />
                                  <button onClick={() => setFormulaPhotos(formulaPhotos.filter((_, idx) => idx !== i))} className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-0.5" type="button"><X size={8} /></button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <button 
                          onClick={async () => {
                            if (!newFormula && formulaPhotos.length === 0) return;
                            const record = customerRecords.find(r => r.phone === editCustomerForm.phone) || ({
                              name: editCustomerForm.name,
                              phone: editCustomerForm.phone,
                              email: editCustomerForm.email,
                              formulas: []
                            } as CustomerRecord);
                            
                            const newEntry = {
                              date: new Date().toISOString(),
                              text: `[${customerDeptFilter.toUpperCase()}] ${newFormula}`,
                              photos: formulaPhotos
                            };
                            
                            const updatedFormulas = [newEntry, ...(record.formulas || [])];
                            
                            if (record.id) {
                              await updateDoc(doc(db, 'clientes_historico', record.id), { formulas: updatedFormulas });
                            } else {
                              await addDoc(collection(db, 'clientes_historico'), { ...record, formulas: updatedFormulas });
                            }
                            
                            setNewFormula('');
                            setFormulaPhotos([]);
                            toast.success('Formula saved successfully!');
                          }}
                          className="w-full py-2 bg-black text-white rounded-xl text-xs font-bold"
                          type="button"
                        >
                          REGISTER FORMULA / PHOTO
                        </button>
                      </div>

                      <div className="space-y-4 mt-4">
                        {customerRecords.find(r => r.phone === editCustomerForm.phone)?.formulas?.map((entry, i) => (
                          <div key={i} className="p-4 bg-white border rounded-2xl shadow-sm space-y-2">
                            <div className="flex justify-between items-center text-[10px] font-bold opacity-40 italic">
                              <span>{new Date(entry.date).toLocaleDateString()}</span>
                            </div>
                            <p className="text-sm border-l-4 pl-3 py-1 opacity-80" style={{ borderColor: settings.primaryColor }}>{entry.text}</p>
                            {entry.photos && entry.photos.length > 0 && (
                              <div className="grid grid-cols-4 gap-2">
                                {entry.photos.map((p, idx) => (
                                  <img key={idx} src={p} alt="" className="w-full aspect-square rounded-xl object-cover cursor-pointer hover:opacity-80 transition-all shadow-sm" onClick={() => window.open(p, '_blank')} />
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-bold border-b pb-2 flex items-center gap-2">
                    <History size={18} /> Appointment History
                  </h4>
                  
                  {customerDeptFilter === 'all' ? (
                     <div className="p-8 bg-black/5 border-2 border-dashed rounded-3xl text-center space-y-2">
                        <Lock size={24} className="mx-auto opacity-20" />
                        <p className="text-xs font-bold opacity-40 uppercase tracking-widest">History Locked</p>
                        <p className="text-[10px] opacity-30 italic">Detailed service history and values are hidden in the general view. Use a department filter + password to access.</p>
                     </div>
                  ) : (
                    <div className="space-y-3">
                      {orders
                        .filter(o => o.phone === editCustomerForm.phone || o.customerName === editCustomerForm.name)
                        .filter(o => o.items.some(i => i.department === customerDeptFilter))
                        .sort((a, b) => {
                          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
                          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
                          return dateB - dateA;
                        })
                        .map((order, idx) => (
                          <div key={idx} className="p-4 bg-white/50 rounded-2xl border border-white/20 space-y-2">
                            <div className="flex justify-between items-start">
                              <div className="text-xs font-bold opacity-40 uppercase">
                                {order.appointmentDate || order.pickupDate} {order.appointmentTime}
                              </div>
                              <div className={cn(
                                "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase",
                                order.status === 'completed' ? "bg-green-100 text-green-600" : "bg-yellow-100 text-yellow-600"
                              )}>
                                {order.status === 'completed' ? 'Completed' : 'Pending'}
                              </div>
                            </div>
                            <div className="space-y-1">
                              {order.items.filter(i => i.department === customerDeptFilter).map((item, i) => (
                                <div key={i} className="text-sm flex justify-between">
                                  <span>{item.quantity}x {item.title}</span>
                                  <span className="opacity-60">{currencySymbol} {(item.price * item.quantity).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                            <div className="pt-2 border-t flex justify-between items-end">
                              <div className="space-y-1">
                                <span className="text-[10px] font-bold opacity-40 uppercase block">Total ({customerDeptFilter.toUpperCase()})</span>
                                <span className="font-bold">{currencySymbol} {order.items.filter(i => i.department === customerDeptFilter).reduce((sum, i) => sum + (i.price * i.quantity), 0).toFixed(2)}</span>
                              </div>
                              {order.paymentMethod && (
                                <div className="text-right space-y-1">
                                  <span className="text-[10px] font-bold opacity-40 uppercase block">Method</span>
                                  <span className="text-xs font-medium opacity-80">{order.paymentMethod}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      {orders.filter(o => (o.phone === editCustomerForm.phone || o.customerName === editCustomerForm.name) && o.items.some(i => i.department === customerDeptFilter)).length === 0 && (
                        <p className="text-xs opacity-40 italic text-center py-4">No appointments found for {customerDeptFilter.toUpperCase()}.</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  <button onClick={updateCustomer} className="flex-1 py-4 rounded-xl text-white font-bold text-lg" style={{ backgroundColor: settings.primaryColor }}>Save Changes</button>
                  <button onClick={() => setIsEditingCustomer(null)} className="flex-1 py-4 rounded-xl bg-gray-100 font-bold text-lg">Close</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {isEditingOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="glass p-8 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold">Edit Order</h3>
                <button onClick={() => setIsEditingOrder(null)} className="p-2 hover:bg-black/5 rounded-full"><X size={20} /></button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase opacity-40">Customer Name</label>
                  <input type="text" className="w-full p-3 rounded-xl border" value={editOrderForm.customerName} onChange={e => setEditOrderForm({...editOrderForm, customerName: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase opacity-40">WhatsApp</label>
                  <input type="text" className="w-full p-3 rounded-xl border" value={editOrderForm.phone} onChange={e => setEditOrderForm({...editOrderForm, phone: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase opacity-40">Date</label>
                  <input type="date" className="w-full p-3 rounded-xl border" value={editOrderForm.appointmentDate || editOrderForm.pickupDate} onChange={e => setEditOrderForm({...editOrderForm, appointmentDate: e.target.value, pickupDate: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase opacity-40">Time</label>
                  <input type="text" className="w-full p-3 rounded-xl border" value={editOrderForm.appointmentTime} onChange={e => setEditOrderForm({...editOrderForm, appointmentTime: e.target.value})} />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold border-b pb-2">Services</h4>
                {editOrderForm.items?.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-white/50 rounded-xl border">
                    <div className="flex-1 space-y-1">
                      <div className="font-bold">{item.title}</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold opacity-40 tracking-widest">Price:</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs opacity-60">{currencySymbol}</span>
                          <input 
                            type="text" 
                            inputMode="decimal"
                            className="w-20 p-1 border rounded text-xs font-bold outline-none focus:ring-1 ring-black"
                            value={item.price}
                            onChange={(e) => {
                              const val = e.target.value.replace(',', '.');
                              if (val === '' || !isNaN(Number(val))) {
                                const newItems = [...(editOrderForm.items || [])];
                                newItems[idx].price = val === '' ? 0 : parseFloat(val);
                                const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                                setEditOrderForm({ ...editOrderForm, items: newItems, total: newTotal });
                              }
                            }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold opacity-40 tracking-widest">Duration (min):</span>
                        <input 
                          type="number"
                          className="w-20 p-1 border rounded text-xs font-bold outline-none focus:ring-1 ring-black"
                          value={item.duration || 0}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            const newItems = [...(editOrderForm.items || [])];
                            newItems[idx].duration = isNaN(val) ? 0 : val;
                            setEditOrderForm({ ...editOrderForm, items: newItems });
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => {
                        const newItems = [...(editOrderForm.items || [])];
                        if (newItems[idx].quantity > 1) {
                          newItems[idx].quantity--;
                        } else {
                          newItems.splice(idx, 1);
                        }
                        const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                        setEditOrderForm({ ...editOrderForm, items: newItems, total: newTotal });
                      }} className="w-8 h-8 rounded-full border flex items-center justify-center">-</button>
                      <span className="font-bold">{item.quantity}</span>
                      <button type="button" onClick={() => {
                        const newItems = [...(editOrderForm.items || [])];
                        newItems[idx].quantity++;
                        const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                        setEditOrderForm({ ...editOrderForm, items: newItems, total: newTotal });
                      }} className="w-8 h-8 rounded-full border flex items-center justify-center">+</button>
                    </div>
                  </div>
                ))}
                
                <div className="flex gap-2">
                  <select 
                    className="flex-1 p-3 rounded-xl border bg-white"
                    onChange={(e) => {
                      const prod = products.find(p => p.id === e.target.value);
                      if (prod) {
                        const newItems = [...(editOrderForm.items || [])];
                        newItems.push({
                          productId: prod.id,
                          title: prod.title,
                          price: prod.price,
                          quantity: 1
                        });
                        const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                        setEditOrderForm({ ...editOrderForm, items: newItems, total: newTotal });
                        e.target.value = '';
                      }
                    }}
                  >
                    <option value="">+ Add Service</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.title} ({currencySymbol} {p.price.toFixed(2)})</option>)}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t">
                <div className="flex justify-between items-center text-xl font-bold">
                  <span>Final Total</span>
                  <span>{currencySymbol} {editOrderForm.total?.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={handleEditOrder} className="flex-1 py-4 rounded-xl text-white font-bold text-lg" style={{ backgroundColor: settings.primaryColor }}>Save Changes</button>
                <button onClick={() => setIsEditingOrder(null)} className="flex-1 py-4 rounded-xl bg-gray-100 font-bold text-lg">Cancel</button>
              </div>
            </div>
          </div>
        )}

        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="glass p-8 rounded-3xl w-full max-w-sm shadow-2xl text-center space-y-6">
              <h3 className="text-xl font-bold">{confirmModal.title}</h3>
              <p className="opacity-60">{confirmModal.message}</p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))} className="flex-1 py-3 rounded-xl bg-gray-100 font-bold">Cancel</button>
                <button onClick={confirmModal.onConfirm} className="flex-1 py-3 rounded-xl bg-red-600 text-white font-bold">Delete</button>
              </div>
            </div>
          </div>
        )}
        {isAttendingOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white p-4 sm:p-8 rounded-3xl w-full max-w-2xl max-h-[95vh] overflow-y-auto space-y-8">
              <div className="flex justify-between items-start gap-4">
                <h3 className="text-xl sm:text-3xl font-serif font-bold break-words" style={{ color: settings.primaryColor }}>Service: {isAttendingOrder.customerName}</h3>
                <button onClick={() => { setIsAttendingOrder(null); setAttendingStep(1); }} className="p-2 hover:bg-black/5 rounded-full shrink-0" style={{ color: settings.primaryColor }}><X size={24} /></button>
              </div>

              {attendingStep === 1 && (
                <div className="space-y-6">
                  <h4 className="text-xl font-bold border-b pb-2" style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20' }}>Step 1: Confirm Services</h4>
                  <div className="space-y-4">
                    {isAttendingOrder.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center p-4 bg-white rounded-2xl border" style={{ borderColor: settings.primaryColor + '20' }}>
                        <div className="space-y-1">
                          <div className="font-bold" style={{ color: settings.primaryColor }}>{item.title}</div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] uppercase font-bold opacity-40 tracking-widest" style={{ color: settings.primaryColor }}>Unit Price:</span>
                            <div className="flex items-center gap-1">
                              <span className="text-sm opacity-60" style={{ color: settings.primaryColor }}>{currencySymbol}</span>
                              <input 
                                type="text" 
                                inputMode="decimal"
                                className="w-24 p-1 border rounded text-sm font-bold outline-none focus:ring-1"
                                style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '40', '--tw-ring-color': settings.primaryColor } as any}
                                value={item.price}
                                onChange={(e) => {
                                  const val = e.target.value.replace(',', '.');
                                  if (val === '' || !isNaN(Number(val))) {
                                    const newItems = [...isAttendingOrder.items];
                                    newItems[idx].price = val === '' ? 0 : parseFloat(val);
                                    const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                                    setIsAttendingOrder({ ...isAttendingOrder, items: newItems, total: newTotal });
                                  }
                                }}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button onClick={() => {
                            const newItems = [...isAttendingOrder.items];
                            if (newItems[idx].quantity > 1) {
                              newItems[idx].quantity--;
                              const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                              setIsAttendingOrder({ ...isAttendingOrder, items: newItems, total: newTotal });
                            } else {
                              newItems.splice(idx, 1);
                              const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                              setIsAttendingOrder({ ...isAttendingOrder, items: newItems, total: newTotal });
                            }
                          }} className="w-8 h-8 rounded-full border flex items-center justify-center" style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '40' }}>-</button>
                          <span className="font-bold" style={{ color: settings.primaryColor }}>{item.quantity}</span>
                          <button onClick={() => {
                            const newItems = [...isAttendingOrder.items];
                            newItems[idx].quantity++;
                            const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                            setIsAttendingOrder({ ...isAttendingOrder, items: newItems, total: newTotal });
                          }} className="w-8 h-8 rounded-full border flex items-center justify-center" style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '40' }}>+</button>
                        </div>
                      </div>
                    ))}

                    <div className="p-4 border-2 border-dashed rounded-2xl space-y-2" style={{ borderColor: settings.primaryColor + '20' }}>
                      <label className="text-[10px] font-bold uppercase opacity-40 tracking-[0.2em]" style={{ color: settings.primaryColor }}>+ Add more services to this service</label>
                      <select 
                        className="w-full p-3 rounded-xl border bg-white outline-none"
                        style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20' }}
                        onChange={(e) => {
                          const prod = products.find(p => p.id === e.target.value);
                          if (prod) {
                            const newItems = [...isAttendingOrder.items];
                            newItems.push({
                              productId: prod.id,
                              title: prod.title,
                              price: prod.price,
                              quantity: 1,
                              department: prod.department
                            });
                            const newTotal = newItems.reduce((acc, i) => acc + (i.price * i.quantity), 0);
                            setIsAttendingOrder({ ...isAttendingOrder, items: newItems, total: newTotal });
                            e.target.value = '';
                          }
                        }}
                      >
                        <option value="">Buscar Serviço...</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.title} ({currencySymbol} {p.price.toFixed(2)})</option>)}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase opacity-40">Formula Record / Notes</label>
                      <textarea 
                        className="w-full p-3 rounded-xl border focus:ring-1 outline-none" 
                        style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20', '--tw-ring-color': settings.primaryColor } as any}
                        rows={3} 
                        placeholder="Register dyes used, tones, or special notes for this service..."
                        value={newFormula}
                        onChange={e => setNewFormula(e.target.value)}
                      />
                    </div>

                    {!showGiftVoucher ? (
                      <button 
                        onClick={() => setShowGiftVoucher(true)}
                        className="w-full py-4 border-2 border-dashed rounded-2xl font-bold text-sm transition-all"
                        style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '40' }}
                      >
                        + ADICIONAR GIFT CARD OU VOUCHER
                      </button>
                    ) : (
                      <div className="p-6 bg-white rounded-2xl border space-y-4" style={{ borderColor: settings.primaryColor + '20' }}>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold uppercase opacity-60" style={{ color: settings.primaryColor }}>Gift Card [-]</label>
                          <div className="flex items-center gap-2">
                            <span className="font-bold" style={{ color: settings.primaryColor }}>{currencySymbol}</span>
                            <input 
                              type="text" 
                              inputMode="decimal"
                              className="w-24 p-2 rounded-lg border text-right font-bold outline-none focus:ring-1" 
                              style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '40', '--tw-ring-color': settings.primaryColor } as any}
                              value={isAttendingOrder.giftCard === 0 ? '' : isAttendingOrder.giftCard} 
                              onChange={e => {
                                const val = e.target.value.replace(',', '.');
                                if (val === '' || !isNaN(Number(val))) {
                                  setIsAttendingOrder({...isAttendingOrder, giftCard: val === '' ? 0 : parseFloat(val)});
                                }
                              }} 
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold uppercase opacity-60" style={{ color: settings.primaryColor }}>Voucher [-]</label>
                          <div className="flex items-center gap-2">
                            <span className="font-bold" style={{ color: settings.primaryColor }}>{currencySymbol}</span>
                            <input 
                              type="text" 
                              inputMode="decimal"
                              className="w-24 p-2 rounded-lg border text-right font-bold outline-none focus:ring-1" 
                              style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '40', '--tw-ring-color': settings.primaryColor } as any}
                              value={isAttendingOrder.voucher === 0 ? '' : isAttendingOrder.voucher} 
                              onChange={e => {
                                const val = e.target.value.replace(',', '.');
                                if (val === '' || !isNaN(Number(val))) {
                                  setIsAttendingOrder({...isAttendingOrder, voucher: val === '' ? 0 : parseFloat(val)});
                                }
                              }} 
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-6 border-t space-y-2" style={{ borderColor: settings.primaryColor + '20' }}>
                      <div className="flex justify-between text-lg" style={{ color: settings.primaryColor }}>
                        <span>Subtotal</span>
                        <span>{currencySymbol} {isAttendingOrder.total.toFixed(2)}</span>
                      </div>
                      {(isAttendingOrder.giftCard || 0) > 0 && (
                        <div className="flex justify-between text-sm text-red-500">
                          <span>Gift Card</span>
                          <span>-{currencySymbol} {isAttendingOrder.giftCard?.toFixed(2)}</span>
                        </div>
                      )}
                      {(isAttendingOrder.voucher || 0) > 0 && (
                        <div className="flex justify-between text-sm text-red-500">
                          <span>Voucher</span>
                          <span>-{currencySymbol} {isAttendingOrder.voucher?.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-2xl font-bold pt-2" style={{ color: settings.primaryColor }}>
                        <span>Total Value</span>
                        <span>{currencySymbol} {(isAttendingOrder.total - (isAttendingOrder.giftCard || 0) - (isAttendingOrder.voucher || 0)).toFixed(2)}</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        const isUSA = settings.whatsappCountryCode === '+1' && settings.currency === 'USD';
                        setAttendingStep(isUSA ? 2 : 3);
                      }} 
                      className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-xl"
                      style={{ backgroundColor: settings.primaryColor }}
                    >
                      CONFIRM SERVICES (OK)
                    </button>
                  </div>
                </div>
              )}

              {attendingStep === 2 && (
                <div className="space-y-6">
                  <h4 className="text-xl font-bold border-b pb-2" style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20' }}>Step 2: Tip (Gratuity)</h4>
                  <div className="space-y-6">
                    <p className="text-center text-lg opacity-60" style={{ color: settings.primaryColor }}>Would you like to add a tip?</p>
                    <div className="max-w-xs mx-auto space-y-2">
                      <label className="text-xs font-bold uppercase opacity-60" style={{ color: settings.primaryColor }}>Tip / Gratuity</label>
                      <div className="flex items-center gap-2 border-b-2 pb-2" style={{ borderColor: settings.primaryColor }}>
                        <span className="text-2xl font-bold" style={{ color: settings.primaryColor }}>{currencySymbol}</span>
                        <input 
                          type="text" 
                          inputMode="decimal"
                          className="w-full bg-transparent text-3xl font-bold outline-none" 
                          style={{ color: settings.primaryColor }}
                          value={isAttendingOrder.tip === 0 ? '' : isAttendingOrder.tip} 
                          onChange={e => {
                            const val = e.target.value.replace(',', '.');
                            if (val === '' || !isNaN(Number(val))) {
                              setIsAttendingOrder({...isAttendingOrder, tip: val === '' ? 0 : parseFloat(val)});
                            }
                          }} 
                          placeholder="0.00" 
                        />
                      </div>
                    </div>
                    <div className="pt-6 border-t flex justify-between text-3xl font-bold" style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20' }}>
                      <span>Total Paid Amount</span>
                      <span>{currencySymbol} {(isAttendingOrder.total + (isAttendingOrder.tip || 0) - (isAttendingOrder.discount || 0) - (isAttendingOrder.giftCard || 0) - (isAttendingOrder.voucher || 0)).toFixed(2)}</span>
                    </div>
                    <div className="flex gap-4">
                      <button onClick={() => setAttendingStep(1)} className="flex-1 py-4 rounded-2xl font-bold text-lg border" style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20' }}>BACK</button>
                      <button 
                        onClick={() => setAttendingStep(3)} 
                        disabled={isAttendingOrder.tip === undefined}
                        className="flex-1 py-4 rounded-2xl text-white font-bold text-lg shadow-xl disabled:opacity-50"
                        style={{ backgroundColor: settings.primaryColor }}
                      >
                        NEXT
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {attendingStep === 3 && (
                <div className="space-y-6">
                  <h4 className="text-xl font-bold border-b pb-2" style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20' }}>Step 3: Payment Method</h4>
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      {(() => {
                        const isUSA = settings.whatsappCountryCode === '+1' && settings.currency === 'USD';
                        const methods = isUSA 
                          ? ['CASH', 'CREDIT CARD', 'DEBIT CARD', 'VENMO', 'ZELLE', 'PAYPAL'] 
                          : ['CASH', 'CARTÃO CRÉDITO', 'CARTÃO DÉBITO', 'PIX', 'PAYPAL'];
                        return methods.map(method => (
                          <button 
                            key={method} 
                            onClick={() => setIsAttendingOrder({...isAttendingOrder, paymentMethod: method})} 
                            className={cn(
                              "p-6 rounded-2xl border-2 font-bold text-lg transition-all", 
                              isAttendingOrder.paymentMethod === method ? "text-white" : "hover:scale-105"
                            )}
                            style={{ 
                              backgroundColor: isAttendingOrder.paymentMethod === method ? settings.primaryColor : 'transparent',
                              borderColor: settings.primaryColor + (isAttendingOrder.paymentMethod === method ? '' : '20'),
                              color: isAttendingOrder.paymentMethod === method ? '#ffffff' : settings.primaryColor
                            }}
                          >
                            {method}
                          </button>
                        ));
                      })()}
                    </div>

                    {isAttendingOrder.paymentMethod && !['CASH', 'CREDIT CARD', 'DEBIT CARD', 'CARTÃO CRÉDITO', 'CARTÃO DÉBITO'].includes(isAttendingOrder.paymentMethod) && (
                      <div className="p-6 bg-white rounded-3xl border flex flex-col items-center gap-4" style={{ borderColor: settings.primaryColor + '20' }}>
                        <h5 className="font-bold uppercase text-xs opacity-60" style={{ color: settings.primaryColor }}>QR Code {isAttendingOrder.paymentMethod}</h5>
                        {isAttendingOrder.paymentMethod === 'ZELLE' && settings.zelleQR && <img src={settings.zelleQR} className="w-48 h-48 object-contain" />}
                        {isAttendingOrder.paymentMethod === 'VENMO' && settings.venmoQR && <img src={settings.venmoQR} className="w-48 h-48 object-contain" />}
                        {isAttendingOrder.paymentMethod === 'PAYPAL' && settings.paypalQR && <img src={settings.paypalQR} className="w-48 h-48 object-contain" />}
                        {isAttendingOrder.paymentMethod === 'PIX' && settings.pixQR && <img src={settings.pixQR} className="w-48 h-48 object-contain" />}
                      </div>
                    )}

                    <div className="flex gap-4">
                      <button 
                        onClick={() => {
                          const isUSA = settings.whatsappCountryCode === '+1' && settings.currency === 'USD';
                          setAttendingStep(isUSA ? 2 : 1);
                        }} 
                        className="flex-1 py-4 rounded-2xl font-bold text-lg border"
                        style={{ color: settings.primaryColor, borderColor: settings.primaryColor + '20' }}
                      >
                        VOLTAR
                      </button>
                      <button 
                        onClick={async () => {
                          try {
                            const finalTotal = isAttendingOrder.total + (isAttendingOrder.tip || 0) - (isAttendingOrder.discount || 0) - (isAttendingOrder.giftCard || 0) - (isAttendingOrder.voucher || 0);
                            await updateDoc(doc(db, 'pedidos', isAttendingOrder.id), {
                              ...isAttendingOrder,
                              status: 'completed',
                              total: finalTotal,
                              formulaNotes: newFormula
                            });

                            // Save formula to customer history
                            if (newFormula) {
                              const record = customerRecords.find(r => r.phone === isAttendingOrder.phone) || ({
                                name: isAttendingOrder.customerName,
                                phone: isAttendingOrder.phone,
                                email: isAttendingOrder.email || '',
                                formulas: []
                              } as CustomerRecord);
                              
                              const newEntry = {
                                date: new Date().toISOString(),
                                text: `[From Service Finalization] ${newFormula}`,
                                photos: []
                              };
                              
                              const updatedFormulas = [newEntry, ...(record.formulas || [])];
                              
                              if (record.id) {
                                await updateDoc(doc(db, 'clientes_historico', record.id), { formulas: updatedFormulas });
                              } else {
                                await addDoc(collection(db, 'clientes_historico'), { ...record, formulas: updatedFormulas, id: undefined });
                              }
                            }
                            
                            setNewFormula('');
                            const lang = isAttendingOrder.orderLanguage || settings.language || 'pt';
                            const msgs = {
                              pt: {
                                title: 'RESUMO DO ATENDIMENTO',
                                hello: 'Olá',
                                summary: 'Resumo do seu atendimento:',
                                subtotal: 'Subtotal',
                                tip: 'Tip / Gorjeta',
                                discount: 'Desconto',
                                giftCard: 'Gift Card',
                                voucher: 'Voucher',
                                total: 'Total Pago',
                                method: 'Forma de Pagamento',
                                thanks: '_Obrigado pela sua visita ao His & Hers Waxing Studio! 🌸_\n_Te vejo no próximo atendimento, Nathalia_'
                              },
                              en: {
                                title: 'APPOINTMENT SUMMARY',
                                hello: 'Hello',
                                summary: 'Summary of your appointment:',
                                subtotal: 'Subtotal',
                                tip: 'Tip / Gratuity',
                                discount: 'Discount',
                                giftCard: 'Gift Card',
                                voucher: 'Voucher',
                                total: 'Total Paid',
                                method: 'Payment Method',
                                thanks: '_Thank you for visiting His & Hers Waxing Studio! 🌸_\n_See you at your next appointment, Nathalia_'
                              },
                              es: {
                                title: 'RESUMEN DE LA CITA',
                                hello: 'Hola',
                                summary: 'Resumen de tu cita:',
                                subtotal: 'Subtotal',
                                tip: 'Propina',
                                discount: 'Descuento',
                                giftCard: 'Tarjeta de Regalo',
                                voucher: 'Cupón',
                                total: 'Total Pagado',
                                method: 'Forma de Pago',
                                thanks: '_¡Gracias por visitar His & Hers Waxing Studio! 🌸_\n_Nos vemos en su próxima cita, Nathalia_'
                              }
                            };
                            const m = msgs[lang as keyof typeof msgs] || msgs.pt;
                            
                            const thanksMessage = settings.whatsappPostAtendimentoMessage || m.thanks;

                            const message = `${m.hello} *${isAttendingOrder.customerName}*\n` +
                              `${m.summary}\n` +
                              isAttendingOrder.items.map(i => `• ${i.title} : ${currencySymbol} ${(i.price * i.quantity).toFixed(2)}`).join('\n') +
                              (isAttendingOrder.tip ? `\n*${m.tip}:* ${currencySymbol} ${isAttendingOrder.tip.toFixed(2)}` : '') +
                              (isAttendingOrder.discount ? `\n*${m.discount}:* -${currencySymbol} ${isAttendingOrder.discount.toFixed(2)}` : '') +
                              (isAttendingOrder.giftCard ? `\n*${m.giftCard}:* -${currencySymbol} ${isAttendingOrder.giftCard.toFixed(2)}` : '') +
                              (isAttendingOrder.voucher ? `\n*${m.voucher}:* -${currencySymbol} ${isAttendingOrder.voucher.toFixed(2)}` : '') +
                              `\n*${m.total}: ${currencySymbol} ${finalTotal.toFixed(2)}*` +
                              `\n\n${thanksMessage}`;
                            
                            const countryCode = settings.whatsappCountryCode?.replace(/\D/g, '') || '55';
                            let whatsappNumber = isAttendingOrder.phone.replace(/\D/g, '');
                            
                            const url = `https://wa.me/${whatsappNumber.startsWith(countryCode) ? '' : countryCode}${whatsappNumber}?text=${encodeURIComponent(message)}`;
                            window.open(url, '_blank');
                            
                            setIsAttendingOrder(null);
                            setAttendingStep(1);
                            setShowGiftVoucher(false);
                            toast.success('Atendimento finalizado com sucesso!');
                          } catch (err) {
                            toast.error('Erro ao finalizar atendimento.');
                          }
                        }} 
                        disabled={!isAttendingOrder.paymentMethod} 
                        className="flex-[2] py-4 rounded-2xl text-white font-bold text-lg shadow-xl disabled:opacity-50"
                        style={{ backgroundColor: settings.primaryColor }}
                      >
                        FINALIZAR ATENDIMENTO
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {/* Modal Abrir Vaga */}
        {isOpeningGap && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Calendar size={20} style={{ color: settings.primaryColor }} />
                  Abrir Vaga Extras
                </h3>
                <button onClick={() => setIsOpeningGap(null)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold opacity-60 uppercase">Início do Intervalo</label>
                  <input 
                    type="time" 
                    className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-[#865d39] outline-none transition-all"
                    value={gapInput.start}
                    onChange={e => setGapInput({...gapInput, start: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold opacity-60 uppercase">Fim do Intervalo</label>
                  <input 
                    type="time" 
                    className="w-full p-3 rounded-xl border-2 border-gray-100 focus:border-[#865d39] outline-none transition-all"
                    value={gapInput.end}
                    onChange={e => setGapInput({...gapInput, end: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setIsOpeningGap(null)}
                  className="flex-1 py-3 rounded-xl font-bold border-2 border-gray-100 hover:bg-gray-50 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={async () => {
                    if (gapInput.start && gapInput.end) {
                      await updateDoc(doc(db, 'pedidos', isOpeningGap.id), { 
                        gapStart: gapInput.start, 
                        gapEnd: gapInput.end 
                      });
                      toast.success('Intervalo aberto com sucesso!');
                      setIsOpeningGap(null);
                    } else {
                      toast.error('Preencha os dois horários');
                    }
                  }}
                  className="flex-[2] py-3 rounded-xl font-bold text-white shadow-lg active:scale-95 transition-all"
                  style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
                >
                  Confirmar Vaga
                </button>
              </div>
            </motion.div>
          </div>
        )}

      </AnimatePresence>
    </div>
  );
}
