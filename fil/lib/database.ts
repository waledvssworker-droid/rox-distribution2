
'use client';

export interface Category {
  id: number;
  name: string;
  is_active: boolean;
}

export interface Item {
  id: number;
  category_ref: number;
  name: string;
  image_url?: string;
  weight?: string;
  units_per_carton?: number;
  product_code?: string;
  is_active: boolean;
}

export interface Order {
  id: number;
  buyer_name: string;
  created_at: string;
  total: number;
}

export interface OrderItem {
  id: number;
  order_ref: number;
  item_ref: number;
  qty: number;
  note?: string;
}

export interface Settings {
  id: number;
  default_whatsapp_number?: string;
  language: string;
  seed_done: boolean;
}

export interface Buyer {
  id: number;
  name: string;
  phone?: string;
  address?: string;
  created_at: string;
  is_active: boolean;
}

export class LocalDatabase {
  private static instance: LocalDatabase;

  static getInstance(): LocalDatabase {
    if (!LocalDatabase.instance) {
      LocalDatabase.instance = new LocalDatabase();
    }
    return LocalDatabase.instance;
  }

  // Categories
  getCategories(): Category[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem('rox_categories');
    return data ? JSON.parse(data) : [];
  }

  saveCategories(categories: Category[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('rox_categories', JSON.stringify(categories));
  }

  // Items
  getItems(): Item[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem('rox_items');
    return data ? JSON.parse(data) : [];
  }

  saveItems(items: Item[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('rox_items', JSON.stringify(items));
  }

  // Orders
  getOrders(): Order[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem('rox_orders');
    return data ? JSON.parse(data) : [];
  }

  saveOrders(orders: Order[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('rox_orders', JSON.stringify(orders));
  }

  // Order Items
  getOrderItems(): OrderItem[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem('rox_order_items');
    return data ? JSON.parse(data) : [];
  }

  saveOrderItems(orderItems: OrderItem[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('rox_order_items', JSON.stringify(orderItems));
  }

  // Settings
  getSettings(): Settings {
    if (typeof window === 'undefined') return { id: 1, language: 'ar', seed_done: false };
    const data = localStorage.getItem('rox_settings');
    return data ? JSON.parse(data) : { id: 1, language: 'ar', seed_done: false };
  }

  saveSettings(settings: Settings): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('rox_settings', JSON.stringify(settings));
  }

  // Buyers
  getBuyers(): Buyer[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem('rox_buyers');
    return data ? JSON.parse(data) : [];
  }

  saveBuyers(buyers: Buyer[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('rox_buyers', JSON.stringify(buyers));
  }

  // Force reset and reseed data - UPDATED METHOD
  forceReseedData(): void {
    // Clear all existing data
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rox_items');
      localStorage.removeItem('rox_categories');
      localStorage.removeItem('rox_settings');
    }
    
    // Force reseed
    this.seedInitialData();
  }

  // Seed initial data - Updated with all 139 products (98 existing + 41 new)
  seedInitialData(): void {
    const categories: Category[] = [
      { id: 1, name: 'المعكرونة', is_active: true },
      { id: 2, name: 'البسكويت', is_active: true },
      { id: 3, name: 'الصوصات', is_active: true }
    ];

    // All 139 products - pasta, biscuit and sauce products
    const items: Item[] = [
      // Pasta products (1-37)
      { id: 1, category_ref: 1, name: 'سباجيتي رفيعة 1', weight: '500 g', units_per_carton: 20, product_code: 'P001', is_active: true },
      { id: 2, category_ref: 1, name: 'سباجيتي وسط 3', weight: '500 g', units_per_carton: 20, product_code: 'P002', is_active: true },
      { id: 3, category_ref: 1, name: 'سباجيتي سميكة 5', weight: '500 g', units_per_carton: 20, product_code: 'P003', is_active: true },
      { id: 4, category_ref: 1, name: 'سباجيتي لينغويني 11', weight: '500 g', units_per_carton: 20, product_code: 'P004', is_active: true },
      { id: 5, category_ref: 1, name: 'سباجيتي فلات 13', weight: '500 g', units_per_carton: 15, product_code: 'P005', is_active: true },
      { id: 6, category_ref: 1, name: 'سباجيتي 300', weight: '300 g', units_per_carton: 30, product_code: 'P006', is_active: true },
      { id: 7, category_ref: 1, name: 'نجوم 18', weight: '500 g', units_per_carton: 20, product_code: 'P007', is_active: true },
      { id: 8, category_ref: 1, name: 'لسان عصفور 22', weight: '500 g', units_per_carton: 20, product_code: 'P008', is_active: true },
      { id: 9, category_ref: 1, name: 'صدف ناعم 24', weight: '500 g', units_per_carton: 20, product_code: 'P009', is_active: true },
      { id: 10, category_ref: 1, name: 'كوع ناعم 26', weight: '500 g', units_per_carton: 20, product_code: 'P010', is_active: true },
      { id: 11, category_ref: 1, name: 'شعيرية 80', weight: '500 g', units_per_carton: 20, product_code: 'P011', is_active: true },
      { id: 12, category_ref: 1, name: 'حلق ناعم 37', weight: '500 g', units_per_carton: 10, product_code: 'P012', is_active: true },
      { id: 13, category_ref: 1, name: 'بوري سيداني 41', weight: '500 g', units_per_carton: 10, product_code: 'P013', is_active: true },
      { id: 14, category_ref: 1, name: 'بوري ريغاتوني 43', weight: '500 g', units_per_carton: 10, product_code: 'P014', is_active: true },
      { id: 15, category_ref: 1, name: 'بورري ألكيدولي 45', weight: '501 g', units_per_carton: 10, product_code: 'P015', is_active: true },
      { id: 16, category_ref: 1, name: 'بيني رفيع 46', weight: '502 g', units_per_carton: 10, product_code: 'P016', is_active: true },
      { id: 17, category_ref: 1, name: 'كوع عريض لوماكوني 53', weight: '500 g', units_per_carton: 10, product_code: 'P017', is_active: true },
      { id: 18, category_ref: 1, name: 'صدف وسط 54', weight: '500 g', units_per_carton: 10, product_code: 'P018', is_active: true },
      { id: 19, category_ref: 1, name: 'كوع وسط 55', weight: '500 g', units_per_carton: 10, product_code: 'P019', is_active: true },
      { id: 20, category_ref: 1, name: 'غينوتشي 56', weight: '500 g', units_per_carton: 10, product_code: 'P020', is_active: true },
      { id: 21, category_ref: 1, name: 'برغي عريض 57', weight: '500 g', units_per_carton: 10, product_code: 'P021', is_active: true },
      { id: 22, category_ref: 1, name: 'مفتاح كافاتيبي 61', weight: '500 g', units_per_carton: 10, product_code: 'P022', is_active: true },
      { id: 23, category_ref: 1, name: 'برغي رفيع 64', weight: '500 g', units_per_carton: 10, product_code: 'P023', is_active: true },
      { id: 24, category_ref: 1, name: 'بيني رايت 67', weight: '500 g', units_per_carton: 10, product_code: 'P024', is_active: true },
      { id: 25, category_ref: 1, name: 'فراشة 31', weight: '500 g', units_per_carton: 10, product_code: 'P025', is_active: true },
      { id: 26, category_ref: 1, name: 'فيدليني 100', weight: '500 g', units_per_carton: 8, product_code: 'P026', is_active: true },
      { id: 27, category_ref: 1, name: 'تاغيتلي 204', weight: '500 g', units_per_carton: 8, product_code: 'P027', is_active: true },
      { id: 28, category_ref: 1, name: 'فيتوتشيني 205', weight: '500 g', units_per_carton: 8, product_code: 'P028', is_active: true },
      { id: 29, category_ref: 1, name: 'لازانيا 112', weight: '500 g', units_per_carton: 12, product_code: 'P029', is_active: true },
      { id: 30, category_ref: 1, name: 'كانيلوني 115', weight: '250 g', units_per_carton: 12, product_code: 'P030', is_active: true },
      { id: 31, category_ref: 1, name: 'ملون 573', weight: '500 g', units_per_carton: 10, product_code: 'P031', is_active: true },
      { id: 32, category_ref: 1, name: 'بلسمك', weight: '500 ml', units_per_carton: 6, product_code: 'P032', is_active: true },
      { id: 33, category_ref: 1, name: 'بيستو', weight: '130 g', units_per_carton: 12, product_code: 'P033', is_active: true },
      { id: 34, category_ref: 1, name: 'مغربية', weight: '500 g', units_per_carton: 12, product_code: 'P034', is_active: true },
      { id: 35, category_ref: 1, name: 'دايت برغي نخالة', weight: '500 g', units_per_carton: 10, product_code: 'P035', is_active: true },
      { id: 36, category_ref: 1, name: 'دايت بيني نخالة', weight: '500 g', units_per_carton: 10, product_code: 'P036', is_active: true },
      { id: 37, category_ref: 1, name: 'دايت سباجيتي نخالة', weight: '500 g', units_per_carton: 20, product_code: 'P037', is_active: true },

      // Biscuit products (38-126) - 89 products total (48 existing + 41 new)
      { id: 38, category_ref: 2, name: 'زيرو كعك شورت بريد (405)', weight: '330 g', units_per_carton: 15, product_code: 'B001', is_active: true },
      { id: 39, category_ref: 2, name: 'زيرو كعك الشورت بريد (5646)', weight: '175 g', units_per_carton: 15, product_code: 'B002', is_active: true },
      { id: 40, category_ref: 2, name: 'زيرو ماريا دورادا (646)', weight: '400 g', units_per_carton: 10, product_code: 'B003', is_active: true },
      { id: 41, category_ref: 2, name: 'زيرو بسكويت ماريا (112)', weight: '400 g', units_per_carton: 10, product_code: 'B004', is_active: true },
      { id: 42, category_ref: 2, name: 'زيرو حبوب الفطور الكاملة (495)', weight: '216 g', units_per_carton: 8, product_code: 'B005', is_active: true },
      { id: 43, category_ref: 2, name: 'زيرو ميني شيب شوكو ()', weight: '75 g', units_per_carton: 12, product_code: 'B006', is_active: true },
      { id: 44, category_ref: 2, name: 'زيرو شيب شوكلت 150 غ (630)', weight: '150 g', units_per_carton: 12, product_code: 'B007', is_active: true },
      { id: 45, category_ref: 2, name: 'زيرو شيب شوكلت 125 غ (412)', weight: '125 g', units_per_carton: 12, product_code: 'B008', is_active: true },
      { id: 46, category_ref: 2, name: 'زيرو ويفر الفانيلا (387)', weight: '180 g', units_per_carton: 12, product_code: 'B009', is_active: true },
      { id: 47, category_ref: 2, name: 'زيرو ويفر الشوكولا (394)', weight: '180 g', units_per_carton: 12, product_code: 'B010', is_active: true },
      { id: 48, category_ref: 2, name: 'زيرو ويفر الفانيلا 60غ ()', weight: '60 g', units_per_carton: 1, product_code: 'B011', is_active: true },
      { id: 49, category_ref: 2, name: 'زيرو ويفر الشوكولا 60غ ()', weight: '60 g', units_per_carton: 1, product_code: 'B012', is_active: true },
      { id: 50, category_ref: 2, name: 'زيرو دايجستيف (838)', weight: '400 g', units_per_carton: 15, product_code: 'B013', is_active: true },
      { id: 51, category_ref: 2, name: 'زيرو دايجستيف شوكليت (323)', weight: '270 g', units_per_carton: 15, product_code: 'B014', is_active: true },
      { id: 52, category_ref: 2, name: 'زيرو دايجستيف الشوفان (3264)', weight: '410 g', units_per_carton: 15, product_code: 'B015', is_active: true },
      { id: 53, category_ref: 2, name: 'زيرو الشوفان بالشوكولا (802)', weight: '275 g', units_per_carton: 15, product_code: 'B016', is_active: true },
      { id: 54, category_ref: 2, name: 'زيرو ساندويش الزبادي (488)', weight: '220 g', units_per_carton: 8, product_code: 'B017', is_active: true },
      { id: 55, category_ref: 2, name: 'زيرو ساندويش الكريمة (145)', weight: '147 g', units_per_carton: 16, product_code: 'B018', is_active: true },
      { id: 56, category_ref: 2, name: 'زيرو ساندويش الشوكولا (781)', weight: '250 g', units_per_carton: 18, product_code: 'B019', is_active: true },
      { id: 57, category_ref: 2, name: 'زيرو حلقات الشوكولا (320)', weight: '128 g', units_per_carton: 18, product_code: 'B020', is_active: true },
      { id: 58, category_ref: 2, name: 'زيرو سناك الشوفان بالنارنج (842)', weight: '144 g', units_per_carton: 16, product_code: 'B021', is_active: true },
      { id: 59, category_ref: 2, name: 'زيرو سناك الصويا (828)', weight: '144 g', units_per_carton: 16, product_code: 'B022', is_active: true },
      { id: 60, category_ref: 2, name: 'زيرو سناك الشوكولا النباتي (466)', weight: '150 g', units_per_carton: 16, product_code: 'B023', is_active: true },
      { id: 61, category_ref: 2, name: 'زيرو رونديتو (076)', weight: '186 g', units_per_carton: 16, product_code: 'B024', is_active: true },
      { id: 62, category_ref: 2, name: 'زيرو لوح الشوكولا (277)', weight: '150 g', units_per_carton: 12, product_code: 'B025', is_active: true },
      { id: 63, category_ref: 2, name: 'زيرو اللوح المشكل سورتيدو (642)', weight: '319 g', units_per_carton: 6, product_code: 'B026', is_active: true },
      { id: 64, category_ref: 2, name: 'زيرو رقائق الشوفان النباتية بالحليب (435)', weight: '150 g', units_per_carton: 12, product_code: 'B027', is_active: true },
      { id: 65, category_ref: 2, name: 'زيرو رقائق الشوفان النباتية بالشوكولا (442)', weight: '150 g', units_per_carton: 12, product_code: 'B028', is_active: true },
      { id: 66, category_ref: 2, name: 'زيرو الخبز المحمص 200غ ()', weight: '200 g', units_per_carton: 15, product_code: 'B029', is_active: true },
      { id: 67, category_ref: 2, name: 'زيرو الخبز المحمص 400غ (506)', weight: '400 g', units_per_carton: 7, product_code: 'B030', is_active: true },
      { id: 68, category_ref: 2, name: 'زيرو بسكويت فايبر (399)', weight: '170 g', units_per_carton: 16, product_code: 'B031', is_active: true },
      { id: 69, category_ref: 2, name: 'سيريال بسكويت كلاسيكي (983)', weight: '280 g', units_per_carton: 16, product_code: 'B032', is_active: true },
      { id: 70, category_ref: 2, name: 'سيريال بسكويت هش كوركنت (372)', weight: '265 g', units_per_carton: 16, product_code: 'B033', is_active: true },
      { id: 71, category_ref: 2, name: 'سيريال بسكويت الشوكولا (9976)', weight: '280 g', units_per_carton: 16, product_code: 'B034', is_active: true },
      { id: 72, category_ref: 2, name: 'سيريال بسكويت كلاسيكي بدون سكر (683)', weight: '280 g', units_per_carton: 16, product_code: 'B035', is_active: true },
      { id: 73, category_ref: 2, name: 'سيريال ساندويش كريمة الفواكه (884)', weight: '220 g', units_per_carton: 8, product_code: 'B036', is_active: true },
      { id: 74, category_ref: 2, name: 'سيريال ساندويش دبل كاكاو (267)', weight: '200 g', units_per_carton: 8, product_code: 'B037', is_active: true },
      { id: 75, category_ref: 2, name: 'سيريال ساندويش الشوكولا (891)', weight: '200 g', units_per_carton: 8, product_code: 'B038', is_active: true },
      { id: 76, category_ref: 2, name: 'سيريال ساندوش الزيادي الخالي من السكر (676)', weight: '220 g', units_per_carton: 8, product_code: 'B039', is_active: true },
      { id: 77, category_ref: 2, name: 'سيريال براوني (3422)', weight: '202.5 g', units_per_carton: 7, product_code: 'B040', is_active: true },
      { id: 78, category_ref: 2, name: 'سيريال ميلتي فروت (415)', weight: '144 g', units_per_carton: 8, product_code: 'B041', is_active: true },
      { id: 79, category_ref: 2, name: 'دايجستيف 245غ ()', weight: '245 g', units_per_carton: 1, product_code: 'B042', is_active: true },
      { id: 80, category_ref: 2, name: 'دايجستف رقائق (61)', weight: '270 g', units_per_carton: 12, product_code: 'B043', is_active: true },
      { id: 81, category_ref: 2, name: 'دايجستيف كلاسيك 250غ (121)', weight: '250 g', units_per_carton: 12, product_code: 'B044', is_active: true },
      { id: 82, category_ref: 2, name: 'دايجستيف كلاسيك 400غ (786)', weight: '400 g', units_per_carton: 20, product_code: 'B045', is_active: true },
      { id: 83, category_ref: 2, name: 'دايجستيف قليل الدهون 250غ ()', weight: '250 g', units_per_carton: 12, product_code: 'B046', is_active: true },
      { id: 84, category_ref: 2, name: 'دايجستيف قليل الدهون 400غ (854)', weight: '400 g', units_per_carton: 15, product_code: 'B047', is_active: true },
      { id: 85, category_ref: 2, name: 'دايجستيف موسيلي بالفواكه 230غ ()', weight: '230 g', units_per_carton: 12, product_code: 'B048', is_active: true },

      // NEW BISCUIT PRODUCTS (86-126) - 41 new products
      { id: 86, category_ref: 2, name: 'دايجستيف موسيلي بالفواكه 365غ (976)', weight: '365 g', units_per_carton: 15, product_code: 'B049', is_active: true },
      { id: 87, category_ref: 2, name: 'دايجستيف الشوكولا (512)', weight: '300 g', units_per_carton: 24, product_code: 'B050', is_active: true },
      { id: 88, category_ref: 2, name: 'دايجستيف الشوفان والشوكولا 265غ (30)', weight: '265 g', units_per_carton: 12, product_code: 'B051', is_active: true },
      { id: 89, category_ref: 2, name: 'دايجستيف الشوفان والشوكولا 425غ (969)', weight: '425 g', units_per_carton: 15, product_code: 'B052', is_active: true },
      { id: 90, category_ref: 2, name: 'دايجستيف الشوفان والنارنج 265غ ()', weight: '265 g', units_per_carton: 15, product_code: 'B053', is_active: true },
      { id: 91, category_ref: 2, name: 'دايجستيف الشوفان والنارنج 425غ (575)', weight: '425 g', units_per_carton: 15, product_code: 'B054', is_active: true },
      { id: 92, category_ref: 2, name: 'دايجسستيف الشوفان بالشوكولا والنارنج (468)', weight: '280 g', units_per_carton: 12, product_code: 'B055', is_active: true },
      { id: 93, category_ref: 2, name: 'دايجستيف ميني شوكلت ()', weight: '100 g', units_per_carton: 12, product_code: 'B056', is_active: true },
      { id: 94, category_ref: 2, name: 'هوكيز حبوب صغيرة (950)', weight: '160 g', units_per_carton: 8, product_code: 'B057', is_active: true },
      { id: 95, category_ref: 2, name: 'هوكيز حبوب الكاكاو الصغيرة (253)', weight: '250 g', units_per_carton: 12, product_code: 'B058', is_active: true },
      { id: 96, category_ref: 2, name: 'هوكيز ميغا (574)', weight: '220 g', units_per_carton: 10, product_code: 'B059', is_active: true },
      { id: 97, category_ref: 2, name: 'هوكيز حيوانات (618)', weight: '600 g', units_per_carton: 14, product_code: 'B060', is_active: true },
      { id: 98, category_ref: 2, name: 'باركيو كاكاو (550)', weight: '150 g', units_per_carton: 16, product_code: 'B061', is_active: true },
      { id: 99, category_ref: 2, name: 'باركيو شوكولا (543)', weight: '150 g', units_per_carton: 16, product_code: 'B062', is_active: true },
      { id: 100, category_ref: 2, name: 'باركيو ليمون (529)', weight: '150 g', units_per_carton: 16, product_code: 'B063', is_active: true },
      { id: 101, category_ref: 2, name: 'باركيو كريما (536)', weight: '150 g', units_per_carton: 16, product_code: 'B064', is_active: true },
      { id: 102, category_ref: 2, name: 'كريكر ميني فيش (181)', weight: '350 g', units_per_carton: 12, product_code: 'B065', is_active: true },
      { id: 103, category_ref: 2, name: 'بايتس ميني الجبن (1930)', weight: '250 g', units_per_carton: 12, product_code: 'B066', is_active: true },
      { id: 104, category_ref: 2, name: 'بايتس الكينوا والشيا (943)', weight: '160 g', units_per_carton: 8, product_code: 'B067', is_active: true },
      { id: 105, category_ref: 2, name: 'بايتس الكينوا والشيا (947)', weight: '250 g', units_per_carton: 12, product_code: 'B068', is_active: true },
      { id: 106, category_ref: 2, name: 'كريكر بسكويت مملح 100غ (309)', weight: '100 g', units_per_carton: 24, product_code: 'B069', is_active: true },
      { id: 107, category_ref: 2, name: 'كريكر بسكويت مملح 300غ (316)', weight: '300 g', units_per_carton: 8, product_code: 'B070', is_active: true },
      { id: 108, category_ref: 2, name: 'ليدي فينغر 200غ (404)', weight: '200 g', units_per_carton: 12, product_code: 'B071', is_active: true },
      { id: 109, category_ref: 2, name: 'ليدي فينغرز 400غ (689)', weight: '400 g', units_per_carton: 6, product_code: 'B072', is_active: true },
      { id: 110, category_ref: 2, name: 'فيتلدي الفواكه الحمراء (518)', weight: '240 g', units_per_carton: 8, product_code: 'B073', is_active: true },
      { id: 111, category_ref: 2, name: 'فيتلدي ساندويش الزبادي (525)', weight: '220 g', units_per_carton: 8, product_code: 'B074', is_active: true },
      { id: 112, category_ref: 2, name: 'كريما جونيير 170غ (247)', weight: '170 g', units_per_carton: 16, product_code: 'B075', is_active: true },
      { id: 113, category_ref: 2, name: 'كريما كانال (720)', weight: '470 g', units_per_carton: 7, product_code: 'B076', is_active: true },
      { id: 114, category_ref: 2, name: 'رقائق الشوفان النباتية بالشوكولا الغامقة (497)', weight: '150 g', units_per_carton: 12, product_code: 'B077', is_active: true },
      { id: 115, category_ref: 2, name: 'رقائق الشوفان النباتية بشكولا الحليب (480)', weight: '150 g', units_per_carton: 12, product_code: 'B078', is_active: true },
      { id: 116, category_ref: 2, name: 'دو دبل كاكاو (406)', weight: '500 g', units_per_carton: 20, product_code: 'B079', is_active: true },
      { id: 117, category_ref: 2, name: 'كوكيز ميني شوكو بومب ()', weight: '160 g', units_per_carton: 8, product_code: 'B080', is_active: true },
      { id: 118, category_ref: 2, name: 'ميني شوجر فري يورب ()', weight: '200 g', units_per_carton: 1, product_code: 'B081', is_active: true },
      { id: 119, category_ref: 2, name: 'بترفلاي 165غ (307)', weight: '165 g', units_per_carton: 1, product_code: 'B082', is_active: true },
      { id: 120, category_ref: 2, name: 'بيو ماريا (923)', weight: '350 g', units_per_carton: 10, product_code: 'B083', is_active: true },
      { id: 121, category_ref: 2, name: 'بيو ماريا دورادا (307)', weight: '400 g', units_per_carton: 10, product_code: 'B084', is_active: true },
      { id: 122, category_ref: 2, name: 'بيو ماريا انتيجرال (369)', weight: '400 g', units_per_carton: 10, product_code: 'B085', is_active: true },
      { id: 123, category_ref: 2, name: 'بيو دايجستيف شيا (330)', weight: '270 g', units_per_carton: 12, product_code: 'B086', is_active: true },
      { id: 124, category_ref: 2, name: 'بيو دايجستيف الشوفان بالفواكه (586)', weight: '270 g', units_per_carton: 12, product_code: 'B087', is_active: true },
      { id: 125, category_ref: 2, name: 'بيو دايجستيف الشوفان بالشوكولا (579)', weight: '270 g', units_per_carton: 12, product_code: 'B088', is_active: true },
      { id: 126, category_ref: 2, name: 'بيو الشوفان (067)', weight: '250 g', units_per_carton: 12, product_code: 'B089', is_active: true },
      { id: 127, category_ref: 2, name: 'بيو شيب شوكلت (050)', weight: '250 g', units_per_carton: 12, product_code: 'B090', is_active: true },
      { id: 128, category_ref: 2, name: 'بيو الحبوب الأربعة (834)', weight: '170 g', units_per_carton: 16, product_code: 'B091', is_active: true },

      // Sauce products (129-139) - 13 products (original IDs updated)
      { id: 129, category_ref: 3, name: 'أميريغو مايونيز (250 mL)', weight: '250 ml', units_per_carton: 12, product_code: 'S001', is_active: true },
      { id: 130, category_ref: 3, name: 'أميريغو مايونيز (1000 mL)', weight: '1000 ml', units_per_carton: 6, product_code: 'S002', is_active: true },
      { id: 131, category_ref: 3, name: 'أميريغو مايونيز (3.8 L)', weight: '3.8 l', units_per_carton: 4, product_code: 'S003', is_active: true },
      { id: 132, category_ref: 3, name: 'أميريغو ماسترد / خردل (3.8 L)', weight: '3.8 l', units_per_carton: 4, product_code: 'S004', is_active: true },
      { id: 133, category_ref: 3, name: 'أميريغو صوص الباربكيو (3.8 L)', weight: '3.8 l', units_per_carton: 4, product_code: 'S005', is_active: true },
      { id: 134, category_ref: 3, name: 'أميريغو صوص الصويا (3.8 L)', weight: '3.8 l', units_per_carton: 4, product_code: 'S006', is_active: true },
      { id: 135, category_ref: 3, name: 'ارومات ماسترد / خردل (250g)', weight: '250g', units_per_carton: 12, product_code: 'S007', is_active: true },
      { id: 136, category_ref: 3, name: 'ارومات ماسترد / خردل (454 g)', weight: '454 g', units_per_carton: 12, product_code: 'S008', is_active: true },
      { id: 137, category_ref: 3, name: 'ارومات مايونيز لايت (300 mL)', weight: '300 ml', units_per_carton: 12, product_code: 'S009', is_active: true },
      { id: 138, category_ref: 3, name: 'ارومات صوص الباربكيو (350 g)', weight: '350 g', units_per_carton: 12, product_code: 'S010', is_active: true },
      { id: 139, category_ref: 3, name: 'ارومات صوص البيرغر (300 mL)', weight: '300 ml', units_per_carton: 12, product_code: 'S011', is_active: true },
      { id: 140, category_ref: 3, name: 'ارومات صوص الصويا (150 mL)', weight: '150 ml', units_per_carton: 12, product_code: 'S012', is_active: true },
      { id: 141, category_ref: 3, name: 'ارومات صوص الصويا بدون ملح (150 mL)', weight: '150 ml', units_per_carton: 12, product_code: 'S013', is_active: true }
    ];

    // Sample buyers - REMOVED (no longer adding any buyers by default)
    const buyers: Buyer[] = [];

    this.saveCategories(categories);
    this.saveItems(items);
    this.saveBuyers(buyers);

    const settings = this.getSettings();
    settings.seed_done = true;
    this.saveSettings(settings);
  }

  // Import items from Excel data
  importItemsFromExcel(excelData: string, categoryId: number): boolean {
    try {
      const lines = excelData.trim().split('\n');
      const existingItems = this.getItems();
      const newItems: Item[] = [];
      let maxId = existingItems.length > 0 ? Math.max(...existingItems.map(i => i.id)) : 0;

      lines.forEach((line, index) => {
        const columns = line.split('\t'); // Excel copy uses tabs
        
        if (columns.length >= 4) {
          const [name, weight, unitsPerCarton, productCode] = columns;
          
          if (name && name.trim()) {
            // Check if item already exists
            const existingItem = existingItems.find(item => 
              item.name.toLowerCase() === name.trim().toLowerCase() && 
              item.category_ref === categoryId
            );

            if (!existingItem) {
              newItems.push({
                id: ++maxId,
                category_ref: categoryId,
                name: name.trim(),
                weight: weight ? weight.trim() : '',
                units_per_carton: unitsPerCarton ? parseInt(unitsPerCarton.trim()) || 1 : 1,
                product_code: productCode ? productCode.trim() : '',
                is_active: true
              });
            }
          }
        }
      });

      if (newItems.length > 0) {
        const updatedItems = [...existingItems, ...newItems];
        this.saveItems(updatedItems);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error importing items:', error);
      return false;
    }
  }
}
