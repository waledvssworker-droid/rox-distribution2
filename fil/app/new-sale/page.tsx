
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LocalDatabase, Category, Item, Buyer } from '../../lib/database';
import { saveImageToGallery, shareToWhatsApp, triggerHaptic, isNative } from '../../lib/capacitor';

export default function NewSale() {
  const [buyerName, setBuyerName] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [activeCategory, setActiveCategory] = useState<number>(1);
  const [cart, setCart] = useState<Array<{item: Item, quantity: number}>>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [buyerSearchTerm, setBuyerSearchTerm] = useState('');
  const [showQuantityModal, setShowQuantityModal] = useState(false);
  const [showBuyerSuggestions, setShowBuyerSuggestions] = useState(false);
  const [showProductsModal, setShowProductsModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedBuyer, setSelectedBuyer] = useState<Buyer | null>(null);
  const [showNewBuyerModal, setShowNewBuyerModal] = useState(false);
  const [newBuyerData, setNewBuyerData] = useState({ name: '', phone: '', address: '' });
  const [showAddBuyerOption, setShowAddBuyerOption] = useState(false);
  const [itemSearchTerm, setItemSearchTerm] = useState('');
  const [showInvoiceOptionsModal, setShowInvoiceOptionsModal] = useState(false);
  const [completedOrderId, setCompletedOrderId] = useState<number | null>(null);
  const [showCustomQuantityModal, setShowCustomQuantityModal] = useState(false);
  const [customQuantityInput, setCustomQuantityInput] = useState('');

  const db = LocalDatabase.getInstance();
  const router = useRouter();

  useEffect(() => {
    setCategories(db.getCategories());
    setItems(db.getItems());
    setBuyers(db.getBuyers());
    
    // Check if buyer is passed via URL
    const urlParams = new URLSearchParams(window.location.search);
    const buyerParam = urlParams.get('buyer');
    if (buyerParam) {
      const decodedName = decodeURIComponent(buyerParam);
      setBuyerName(decodedName);
      // Find buyer in database
      const foundBuyer = db.getBuyers().find(b => b.name === decodedName && b.is_active);
      if (foundBuyer) {
        setSelectedBuyer(foundBuyer);
      }
    }
  }, []);

  // Enhanced filtering with similar names when searching
  const getFilteredBuyers = () => {
    if (buyerSearchTerm.length < 3) {
      return buyers.filter(buyer =>
        buyer.is_active &&
        buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase())
      ).slice(0, 5);
    }

    // For 3+ characters, show exact matches first, then similar names
    const exactMatches = buyers.filter(buyer =>
      buyer.is_active &&
      buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase())
    );

    const similarMatches = buyers.filter(buyer =>
      buyer.is_active &&
      !buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase()) &&
      (buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase().substring(0, 3)) ||
       buyerSearchTerm.toLowerCase().includes(buyer.name.toLowerCase().substring(0, 3)))
    );

    return [...exactMatches, ...similarMatches].slice(0, 8);
  };

  const filteredBuyers = getFilteredBuyers();

  // Check if buyer name exists in database
  const checkBuyerExists = (name: string) => {
    return buyers.some(buyer => 
      buyer.is_active && buyer.name.toLowerCase() === name.toLowerCase()
    );
  };

  // Handle buyer search input change
  const handleBuyerSearchChange = (value: string) => {
    setBuyerSearchTerm(value);
    setShowBuyerSuggestions(value.length > 0);
    
    // Show add buyer option if name doesn't exist and has content
    if (value.trim() && !checkBuyerExists(value.trim())) {
      setShowAddBuyerOption(true);
    } else {
      setShowAddBuyerOption(false);
    }
  };

  // Filter items for products modal
  const filteredItems = items.filter(item => 
    item.category_ref === activeCategory && 
    item.is_active &&
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter items by search term for item search
  const getFilteredItemsBySearch = () => {
    if (!itemSearchTerm.trim()) return [];
    
    return items.filter(item => 
      item.is_active &&
      item.name.toLowerCase().includes(itemSearchTerm.toLowerCase())
    ).slice(0, 10);
  };

  const handleAddToCart = async (item: Item) => {
    await triggerHaptic('light');
    setSelectedItem(item);
    setQuantity(1);
    setShowQuantityModal(true);
  };

  const confirmAddToCart = async () => {
    if (selectedItem && quantity > 0) {
      await triggerHaptic('medium');
      const existingItem = cart.find(c => c.item.id === selectedItem.id);
      if (existingItem) {
        setCart(cart.map(c => 
          c.item.id === selectedItem.id 
            ? { ...c, quantity: c.quantity + quantity }
            : c
        ));
      } else {
        setCart([...cart, { item: selectedItem, quantity }]);
      }
    }
    setShowQuantityModal(false);
    setSelectedItem(null);
  };

  const removeFromCart = async (itemId: number) => {
    await triggerHaptic('light');
    setCart(cart.filter(c => c.item.id !== itemId));
  };

  const updateCartQuantity = async (itemId: number, newQuantity: number) => {
    await triggerHaptic('light');
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    
    setCart(cart.map(c => 
      c.item.id === itemId ? { ...c, quantity: newQuantity } : c
    ));
  };

  const getTotalItems = () => {
    return cart.reduce((sum, c) => sum + c.quantity, 0);
  };

  const selectBuyer = async (buyer: Buyer) => {
    await triggerHaptic('light');
    setBuyerName(buyer.name);
    setSelectedBuyer(buyer);
    setBuyerSearchTerm('');
    setShowBuyerSuggestions(false);
    setShowAddBuyerOption(false);
  };

  const confirmBuyerSelection = () => {
    if (!buyerSearchTerm.trim()) return;

    // Check if buyer exists in database
    const existingBuyer = buyers.find(b => 
      b.is_active && b.name.toLowerCase() === buyerSearchTerm.toLowerCase()
    );

    if (existingBuyer) {
      setBuyerName(existingBuyer.name);
      setSelectedBuyer(existingBuyer);
      setBuyerSearchTerm('');
      setShowBuyerSuggestions(false);
      setShowAddBuyerOption(false);
    } else {
      // Show enhanced modal to add new buyer with full details
      setNewBuyerData({ 
        name: buyerSearchTerm.trim(), 
        phone: '', 
        address: '' 
      });
      setShowNewBuyerModal(true);
    }
  };

  // Open add buyer modal directly
  const openAddBuyerModal = () => {
    setNewBuyerData({ 
      name: buyerSearchTerm.trim(), 
      phone: '', 
      address: '' 
    });
    setShowNewBuyerModal(true);
    setShowBuyerSuggestions(false);
  };

  const addNewBuyer = async () => {
    if (!newBuyerData.name.trim()) return;

    await triggerHaptic('medium');
    const newBuyer: Buyer = {
      id: buyers.length > 0 ? Math.max(...buyers.map(b => b.id)) + 1 : 1,
      name: newBuyerData.name.trim(),
      phone: newBuyerData.phone.trim() || undefined,
      address: newBuyerData.address.trim() || undefined,
      created_at: new Date().toISOString(),
      is_active: true
    };

    const updatedBuyers = [...buyers, newBuyer];
    setBuyers(updatedBuyers);
    db.saveBuyers(updatedBuyers);

    // Select the new buyer and continue with sale process
    setSelectedBuyer(newBuyer);
    setBuyerName(newBuyer.name);
    setShowNewBuyerModal(false);
    setNewBuyerData({ name: '', phone: '', address: '' });
    setBuyerSearchTerm('');
    setShowBuyerSuggestions(false);
    setShowAddBuyerOption(false);
  };

  const cancelAddBuyer = () => {
    setShowNewBuyerModal(false);
    setNewBuyerData({ name: '', phone: '', address: '' });
  };

  // Add item from search
  const addItemFromSearch = async (item: Item) => {
    await triggerHaptic('light');
    setSelectedItem(item);
    setQuantity(1);
    setShowQuantityModal(true);
    setItemSearchTerm('');
  };

  // Complete sale
  const completeSale = async () => {
    if (cart.length === 0) return;

    await triggerHaptic('heavy');
    const orders = db.getOrders();
    const orderItems = db.getOrderItems();
    
    const newOrderId = orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1;
    const newOrder = {
      id: newOrderId,
      buyer_name: selectedBuyer!.name,
      created_at: new Date().toISOString(),
      total: getTotalItems()
    };

    const newOrderItems = cart.map((c, index) => ({
      id: orderItems.length + index + 1,
      order_ref: newOrderId,
      item_ref: c.item.id,
      qty: c.quantity,
      note: ''
    }));

    db.saveOrders([...orders, newOrder]);
    db.saveOrderItems([...orderItems, ...newOrderItems]);

    // Clear cart and show options modal
    setCart([]);
    setShowInvoiceOptionsModal(true);
    setCompletedOrderId(newOrderId);
  };

  // Cancel sale
  const cancelSale = () => {
    if (cart.length > 0) {
      if (confirm('هل أنت متأكد من إلغاء عملية البيع؟ سيتم فقدان جميع المنتجات المضافة.')) {
        setCart([]);
        setSelectedBuyer(null);
        setBuyerName('');
        window.location.href = '/';
      }
    } else {
      setSelectedBuyer(null);
      setBuyerName('');
      window.location.href = '/';
    }
  };

  // Format current date
  const getCurrentDate = () => {
    return new Date().toLocaleDateString('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  // Sort cart items alphabetically
  const sortedCartItems = [...cart].sort((a, b) => 
    a.item.name.localeCompare(b.item.name, 'ar')
  );

  // Sort cart items by product_code instead of name
  const sortedCartItemsByCode = [...cart].sort((a, b) => {
    const codeA = a.item.product_code || '';
    const codeB = b.item.product_code || '';
    return codeA.localeCompare(codeB);
  });

  // Format date helper function
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  // Handle quantity click to open custom input modal
  const handleQuantityClick = () => {
    setCustomQuantityInput(quantity.toString());
    setShowCustomQuantityModal(true);
  };

  // Confirm custom quantity input
  const confirmCustomQuantity = async () => {
    const newQuantity = parseInt(customQuantityInput);
    if (newQuantity && newQuantity > 0) {
      await triggerHaptic('light');
      setQuantity(newQuantity);
    }
    setShowCustomQuantityModal(false);
    setCustomQuantityInput('');
  };

  // Cancel custom quantity input
  const cancelCustomQuantity = () => {
    setShowCustomQuantityModal(false);
    setCustomQuantityInput('');
  };

  // Create canvas for invoice
  const createInvoiceCanvas = (order: any, relatedOrderItems: any[]) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Calculate required height based on number of items
    const baseHeight = 600;
    const itemHeight = 40;
    const extraHeight = relatedOrderItems.length * itemHeight;
    canvas.width = 600;
    canvas.height = baseHeight + extraHeight + 150;

    // White background
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header
    ctx.fillStyle = '#4F46E5';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('ROX', canvas.width / 2, 50);

    ctx.fillStyle = '#6B7280';
    ctx.font = '16px Arial';
    ctx.fillText('نظام إدارة المبيعات', canvas.width / 2, 75);

    // Client name and date on same line
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    let y = 130;
    
    ctx.fillText(`العميل: ${order.buyer_name}`, canvas.width - 40, y);
    ctx.textAlign = 'left';
    ctx.fillText(`التاريخ: ${formatDate(order.created_at)}`, 40, y);
    y += 50;

    // Products table header
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('المنتجات', canvas.width / 2, y);
    y += 40;

    // Table setup
    const tableStartY = y;
    const tableWidth = canvas.width - 80;
    const tableStartX = 40;
    const rowHeight = 40;
    const numCol = 50;
    const nameCol = tableWidth - 150;
    const qtyCol = 100;

    // Draw table header with borders
    ctx.fillStyle = '#F3F4F6';
    ctx.fillRect(tableStartX, y, tableWidth, rowHeight);
    
    // Header borders
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 2;
    ctx.strokeRect(tableStartX, y, tableWidth, rowHeight);
    
    // Vertical lines
    ctx.beginPath();
    ctx.moveTo(tableStartX + numCol, y);
    ctx.lineTo(tableStartX + numCol, y + rowHeight);
    ctx.moveTo(tableStartX + numCol + nameCol, y);
    ctx.lineTo(tableStartX + numCol + nameCol, y + rowHeight);
    ctx.stroke();

    // Header text
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('#', tableStartX + numCol / 2, y + 25);
    ctx.fillText('اسم المنتج', tableStartX + numCol + nameCol / 2, y + 25);
    ctx.fillText('الكمية', tableStartX + numCol + nameCol + qtyCol / 2, y + 25);
    
    y += rowHeight;

    // Products rows with clear borders
    ctx.font = '15px Arial';
    relatedOrderItems.forEach((orderItem, index) => {
      const isEvenRow = index % 2 === 0;
      
      // Row background
      ctx.fillStyle = isEvenRow ? '#F9FAFB' : 'white';
      ctx.fillRect(tableStartX, y, tableWidth, rowHeight);

      // Row borders
      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = 1;
      ctx.strokeRect(tableStartX, y, tableWidth, rowHeight);
      
      // Vertical lines
      ctx.beginPath();
      ctx.moveTo(tableStartX + numCol, y);
      ctx.lineTo(tableStartX + numCol, y + rowHeight);
      ctx.moveTo(tableStartX + numCol + nameCol, y);
      ctx.lineTo(tableStartX + numCol + nameCol, y + rowHeight);
      ctx.stroke();

      // Row content
      ctx.fillStyle = '#374151';
      ctx.textAlign = 'center';
      ctx.fillText(`${index + 1}`, tableStartX + numCol / 2, y + 25);
      
      // Product name (right aligned)
      ctx.textAlign = 'right';
      const productName = orderItem.item?.name || 'منتج محذوف';
      ctx.fillText(productName, tableStartX + numCol + nameCol - 10, y + 25);
      
      // Quantity (centered)
      ctx.textAlign = 'center';
      ctx.fillText(`${orderItem.qty}`, tableStartX + numCol + nameCol + qtyCol / 2, y + 25);
      
      y += rowHeight;
    });

    // Table bottom border
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tableStartX, y);
    ctx.lineTo(tableStartX + tableWidth, y);
    ctx.stroke();

    y += 40;
    
    // Summary in one line
    ctx.font = 'bold 18px Arial';
    ctx.fillStyle = '#4F46E5';
    ctx.textAlign = 'center';
    ctx.fillText(`عدد المواد المختارة: ${relatedOrderItems.length}   |   إجمالي البنود: ${order.total}`, canvas.width / 2, y);

    y += 50;
    
    // Footer
    ctx.fillStyle = '#6B7280';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('شكراً لتعاملكم معنا ✨', canvas.width / 2, y);

    return canvas;
  };

  // Enhanced save image method with Capacitor
  const saveImageToDevice = async () => {
    if (!completedOrderId) return;

    try {
      // Get order data from database
      const orders = db.getOrders();
      const orderItems = db.getOrderItems();
      const items = db.getItems();
      
      const order = orders.find(o => o.id === completedOrderId);
      if (!order) return;

      const relatedOrderItems = orderItems
        .filter(oi => oi.order_ref === completedOrderId)
        .map(oi => ({
          ...oi,
          item: items.find(item => item.id === oi.item_ref) || null
        }))
        .filter(oi => oi.item !== null)
        .sort((a, b) => {
          const codeA = a.item?.product_code || '';
          const codeB = b.item?.product_code || '';
          return codeA.localeCompare(codeB);
        });

      const canvas = createInvoiceCanvas(order, relatedOrderItems);
      if (!canvas) {
        alert('❌ فشل في إنشاء الفاتورة');
        return;
      }

      const fileName = `فاتورة-${order.buyer_name}-${Date.now()}.jpg`;
      const success = await saveImageToGallery(canvas, fileName);

      if (success) {
        if (isNative()) {
          alert('✅ تم حفظ الفاتورة في مجلد المستندات بنجاح!\n\n📁 يمكنك العثور عليها في:\n• Android: مجلد المستندات/ROX\n• iOS: ملفات التطبيق\n\n📤 يمكنك الآن مشاركتها من معرض الصور');
        } else {
          alert('✅ تم تحميل الفاتورة بنجاح!\n\n📁 تحقق من مجلد "التنزيلات"\n📱 يمكنك الآن مشاركتها');
        }
      } else {
        alert('❌ فشل في حفظ الفاتورة');
      }

    } catch (error) {
      console.error('خطأ في حفظ الصورة:', error);
      alert('❌ حدث خطأ في حفظ الفاتورة');
    }
    
    setShowInvoiceOptionsModal(false);
    if (completedOrderId) {
      router.push(`/invoice/${completedOrderId}`);
    }
  };

  // Enhanced WhatsApp sharing with Capacitor
  const sendImageViaWhatsApp = async () => {
    if (!completedOrderId) return;

    try {
      // Get order data from database
      const orders = db.getOrders();
      const orderItems = db.getOrderItems();
      const items = db.getItems();
      
      const order = orders.find(o => o.id === completedOrderId);
      if (!order) return;

      const relatedOrderItems = orderItems
        .filter(oi => oi.order_ref === completedOrderId)
        .map(oi => ({
          ...oi,
          item: items.find(item => item.id === oi.item_ref) || null
        }))
        .filter(oi => oi.item !== null)
        .sort((a, b) => {
          const codeA = a.item?.product_code || '';
          const codeB = b.item?.product_code || '';
          return codeA.localeCompare(codeB);
        });

      const canvas = createInvoiceCanvas(order, relatedOrderItems);
      if (!canvas) {
        alert('❌ فشل في إنشاء الفاتورة');
        return;
      }

      const message = `🧾 فاتورة ROX\n📅 التاريخ: ${formatDate(order.created_at)}\n👤 العميل: ${order.buyer_name}\n\n✨ شكراً لتعاملكم معنا`;
      const fileName = `فاتورة-${order.buyer_name}-${Date.now()}.jpg`;
      
      const success = await shareToWhatsApp(canvas, message, fileName);

      if (success) {
        if (isNative()) {
          alert('✅ تم حفظ الفاتورة وفتح نافذة المشاركة!\n\n📱 اختر الواتساب وأرفق الفاتورة من المعرض');
        } else {
          alert('✅ تم فتح الواتساب مع النص!\n\n📎 أرفق الفاتورة التي تم تحميلها');
        }
      } else {
        alert('❌ فشل في مشاركة الفاتورة');
      }

    } catch (error) {
      console.error('خطأ في إرسال الفاتورة:', error);
      alert('❌ حدث خطأ في إرسال الفاتورة عبر الواتساب');
    }
    
    setShowInvoiceOptionsModal(false);
    if (completedOrderId) {
      router.push(`/invoice/${completedOrderId}`);
    }
  };

  if (!selectedBuyer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 p-6" dir="rtl">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8 mt-4">
            <Link href="/">
              <i className="ri-arrow-right-line text-2xl text-gray-600"></i>
            </Link>
            <h1 className="text-2xl font-bold text-gray-800">عملية بيع جديدة</h1>
            <div></div>
          </div>

          {/* Buyer Name Input */}
          <div className="bg-white rounded-2xl p-8 shadow-lg">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-user-add-line text-4xl text-green-600"></i>
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">اختر المشتري</h2>
              <p className="text-gray-600">ابحث عن المشتري أو أضف مشتري جديد</p>
            </div>

            <div className="relative">
              <input
                type="text"
                value={buyerSearchTerm}
                onChange={(e) => handleBuyerSearchChange(e.target.value)}
                placeholder="ابحث عن المشتري أو اكتب اسم جديد"
                className="w-full p-4 border border-gray-200 rounded-xl text-lg text-center focus:outline-none focus:ring-2 focus:ring-green-500 mb-6"
                autoFocus
              />
              
              {/* Enhanced Buyer Suggestions */}
              {showBuyerSuggestions && buyerSearchTerm.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-10 mt-1 max-h-80 overflow-y-auto">
                  {filteredBuyers.length > 0 ? (
                    <>
                      {/* Exact matches first */}
                      {filteredBuyers.filter(buyer => 
                        buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase())
                      ).map((buyer) => (
                        <div
                          key={buyer.id}
                          onClick={() => selectBuyer(buyer)}
                          className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <div className="font-bold text-gray-800">{buyer.name}</div>
                          {buyer.phone && (
                            <div className="text-sm text-gray-600" dir="ltr">{buyer.phone}</div>
                          )}
                          {buyer.address && (
                            <div className="text-xs text-gray-500">{buyer.address}</div>
                          )}
                        </div>
                      ))}
                      
                      {/* Similar names section for 3+ characters */}
                      {buyerSearchTerm.length >= 3 && filteredBuyers.filter(buyer => 
                        !buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase()) &&
                        (buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase().substring(0, 3)) ||
                         buyerSearchTerm.toLowerCase().includes(buyer.name.toLowerCase().substring(0, 3)))
                      ).length > 0 && (
                        <>
                          <div className="px-3 py-2 bg-yellow-50 border-b border-yellow-100">
                            <div className="text-xs font-bold text-yellow-800">أسماء متشابهة</div>
                          </div>
                          {filteredBuyers.filter(buyer => 
                            !buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase()) &&
                            (buyer.name.toLowerCase().includes(buyerSearchTerm.toLowerCase().substring(0, 3)) ||
                             buyerSearchTerm.toLowerCase().includes(buyer.name.toLowerCase().substring(0, 3)))
                          ).map((buyer) => (
                            <div
                              key={buyer.id}
                              onClick={() => selectBuyer(buyer)}
                              className="p-3 hover:bg-yellow-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                            >
                              <div className="font-bold text-gray-800">{buyer.name}</div>
                              {buyer.phone && (
                                <div className="text-sm text-gray-600" dir="ltr">{buyer.phone}</div>
                              )}
                              {buyer.address && (
                                <div className="text-xs text-gray-500">{buyer.address}</div>
                              )}
                            </div>
                          ))}
                        </>
                      )}
                    </>
                  ) : (
                    <div className="p-4 text-center text-gray-500">
                      <i className="ri-user-add-line text-2xl mb-2 block"></i>
                      <p className="text-sm">لا توجد مشترين بهذا الاسم</p>
                    </div>
                  )}
                  
                  {/* Add New Buyer Option */}
                  {showAddBuyerOption && buyerSearchTerm.trim() && (
                    <div 
                      onClick={openAddBuyerModal}
                      className="p-3 hover:bg-green-50 cursor-pointer border-t-2 border-green-200 bg-green-25"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                          <i className="ri-user-add-line text-white text-sm"></i>
                        </div>
                        <div>
                          <div className="font-bold text-green-800">إضافة مشتري جديد</div>
                          <div className="text-sm text-green-600">"{buyerSearchTerm.trim()}"</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={confirmBuyerSelection}
              disabled={!buyerSearchTerm.trim()}
              className="w-full bg-green-500 text-white py-4 rounded-xl text-lg font-bold disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-green-600 transition-colors"
            >
              تأكيد الاختيار
            </button>
            
            <Link
              href="/buyers" 
              className="block w-full bg-orange-500 text-white py-4 rounded-xl text-lg font-bold hover:bg-orange-600 transition-colors text-center mt-3"
            >
              إدارة المشترين
            </Link>
          </div>
        </div>

        {/* Enhanced New Buyer Modal */}
        {showNewBuyerModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <i className="ri-user-add-line text-2xl text-blue-600"></i>
                </div>
                <h3 className="text-lg font-bold text-gray-800">إضافة مشتري جديد</h3>
                <p className="text-sm text-gray-600 mt-2">
                  أدخل بيانات المشتري الجديد
                </p>
                <p className="text-xs text-green-600 mt-1">
                  سيتم حفظ المشتري ومتابعة عملية البيع
                </p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    اسم المشتري *
                  </label>
                  <input
                    type="text"
                    value={newBuyerData.name}
                    onChange={(e) => setNewBuyerData({...newBuyerData, name: e.target.value})}
                    placeholder="اسم المشتري"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    رقم الهاتف
                  </label>
                  <input
                    type="tel"
                    value={newBuyerData.phone}
                    onChange={(e) => setNewBuyerData({...newBuyerData, phone: e.target.value})}
                    placeholder="رقم الهاتف (اختياري)"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    العنوان
                  </label>
                  <input
                    type="text"
                    value={newBuyerData.address}
                    onChange={(e) => setNewBuyerData({...newBuyerData, address: e.target.value})}
                    placeholder="العنوان (اختياري)"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <i className="ri-information-line text-green-600"></i>
                    <p className="text-sm text-green-800">
                      بعد الحفظ ستتمكن من اختيار المنتجات فوراً
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={cancelAddBuyer}
                  className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold hover:bg-gray-300 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  onClick={addNewBuyer}
                  disabled={!newBuyerData.name.trim()}
                  className="flex-1 py-3 bg-green-500 text-white rounded-xl font-bold disabled:bg-gray-300 hover:bg-green-600 transition-colors"
                >
                  حفظ ومتابعة
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Fixed Header */}
      <div className="fixed top-0 w-full bg-white shadow-sm z-30 p-4">
        <div className="flex items-center justify-between">
          <button onClick={cancelSale}>
            <i className="ri-arrow-right-line text-2xl text-gray-600"></i>
          </button>
          <div className="text-center">
            <h1 className="text-lg font-bold text-gray-800">فاتورة مبيعات</h1>
            <p className="text-sm text-gray-600">ROX</p>
          </div>
          <div></div>
        </div>
      </div>

      {/* Invoice Content */}
      <div className="pt-20 pb-32 p-4">
        {/* Invoice Header */}
        <div className="bg-white rounded-2xl p-4 shadow-lg mb-4">
          <div className="text-center mb-4">
            <h1 className="text-2xl font-['Pacifico'] text-indigo-600 mb-2">ROX</h1>
            <div className="flex justify-between items-center text-lg">
              <span className="font-bold">{selectedBuyer.name}</span>
              <span className="font-bold" suppressHydrationWarning={true}>
                {getCurrentDate()}
              </span>
            </div>
          </div>
        </div>

        {/* Item Search Box */}
        <div className="bg-white rounded-2xl p-4 shadow-lg mb-4">
          <div className="relative">
            <input
              type="text"
              value={itemSearchTerm}
              onChange={(e) => setItemSearchTerm(e.target.value)}
              placeholder="اكتب اسم المنتج للبحث السريع..."
              className="w-full p-4 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <i className="ri-search-line absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            
            {/* Quick search suggestions */}
            {itemSearchTerm.trim() && (
              <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-20 mt-1 max-h-60 overflow-y-auto">
                {getFilteredItemsBySearch().map((item) => (
                  <div
                    key={item.id}
                    onClick={() => addItemFromSearch(item)}
                    className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 flex items-center gap-3"
                  >
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-lg flex items-center justify-center overflow-hidden">
                      <img
                        src={`https://readdy.ai/api/search-image?query=icon%2C%203D%20cartoon%2C%20$%7Bitem.name%7D%2C%20the%20icon%20should%20take%20up%2070%25%20of%20the%20frame%2C%20vibrant%20colors%20with%20soft%20gradients%2C%20minimalist%20design%2C%20smooth%20rounded%20shapes%2C%20subtle%20shading%2C%20no%20outlines%2C%20centered%20composition%2C%20isolated%20on%20white%20background%2C%20playful%20and%20friendly%20aesthetic%2C%20isometric%20perspective%2C%20high%20detail%20quality%2C%20clean%20and%20modern%20look%2C%20single%20object%20focus&width=100&height=100&seq=${item.id}&orientation=squarish`}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-gray-800">{item.name}</p>
                      {item.weight && <p className="text-sm text-gray-600">{item.weight}</p>}
                    </div>
                    <i className="ri-add-line text-indigo-600"></i>
                  </div>
                ))}
                
                {getFilteredItemsBySearch().length === 0 && (
                  <div className="p-4 text-center text-gray-500">
                    <p className="text-sm">لا توجد منتجات بهذا الاسم</p>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="text-center mt-4">
            <button
              onClick={() => setShowProductsModal(true)}
              className="bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-600 transition-colors flex items-center gap-2 mx-auto"
            >
              <i className="ri-grid-line"></i>
              تصفح جميع المنتجات
            </button>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-2xl shadow-lg mb-4">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-800 text-center">المنتجات المحددة</h3>
          </div>
          
          {sortedCartItems.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-shopping-basket-line text-3xl text-gray-400"></i>
              </div>
              <p className="text-gray-600">لم يتم اختيار أي منتجات بعد</p>
              <p className="text-sm text-gray-500 mt-1">ابحث عن المنتجات أو تصفح القائمة لإضافتها</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-3 text-right font-bold text-gray-700 border-b border-gray-200">#</th>
                    <th className="p-3 text-right font-bold text-gray-700 border-b border-gray-200">المنتج</th>
                    <th className="p-3 text-center font-bold text-gray-700 border-b border-gray-200">الكمية</th>
                    <th className="p-3 text-center font-bold text-gray-700 border-b border-gray-200">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedCartItems.map((cartItem, index) => (
                    <tr key={cartItem.item.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="p-3 border-b border-gray-100 text-center font-bold text-indigo-600">
                        {index + 1}
                      </td>
                      <td className="p-3 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-lg flex items-center justify-center overflow-hidden">
                            <img
                              src={`https://readdy.ai/api/search-image?query=icon%2C%203D%20cartoon%2C%20$%7BcartItem.item.name%7D%2C%20the%20icon%20should%20take%20up%2070%25%20of%20the%20frame%2C%20vibrant%20colors%20with%20soft%20gradients%2C%20minimalist%20design%2C%20smooth%20rounded%20shapes%2C%20subtle%20shading%2C%20no%20outlines%2C%20centered%20composition%2C%20isolated%20on%20white%20background%2C%20playful%20and%20friendly%20aesthetic%2C%20isometric%20perspective%2C%20high%20detail%20quality%2C%20clean%20and%20modern%20look%2C%20single%20object%20focus&width=100&height=100&seq=${cartItem.item.id}&orientation=squarish`}
                              alt={cartItem.item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-bold text-gray-800">{cartItem.item.name}</p>
                            {cartItem.item.weight && (
                              <p className="text-sm text-gray-600">{cartItem.item.weight}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 border-b border-gray-100">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => updateCartQuantity(cartItem.item.id, cartItem.quantity - 1)}
                            className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition-colors"
                          >
                            <i className="ri-subtract-line text-sm"></i>
                          </button>
                          <span className="font-bold text-lg min-w-[3rem] text-center">{cartItem.quantity}</span>
                          <button
                            onClick={() => updateCartQuantity(cartItem.item.id, cartItem.quantity + 1)}
                            className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition-colors"
                          >
                            <i className="ri-add-line text-sm"></i>
                          </button>
                        </div>
                      </td>
                      <td className="p-3 border-b border-gray-100">
                        <div className="flex justify-center">
                          <button
                            onClick={() => removeFromCart(cartItem.item.id)}
                            className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-600 hover:bg-red-200 transition-colors"
                          >
                            <i className="ri-delete-bin-line text-sm"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <td colSpan={2} className="p-4 border-t border-gray-200 font-bold text-gray-700">
                      الإجمالي
                    </td>
                    <td className="p-4 border-t border-gray-200 text-center">
                      <div className="space-y-1">
                        <div className="font-bold text-indigo-600">عدد المواد: {cart.length}</div>
                        <div className="font-bold text-xl text-indigo-600">إجمالي المنتجات: {getTotalItems()}</div>
                      </div>
                    </td>
                    <td className="p-4 border-t border-gray-200"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-0 w-full bg-white border-t border-gray-200 p-4">
        <div className="flex gap-3">
          <button
            onClick={cancelSale}
            className="flex-1 bg-gray-500 text-white py-4 rounded-xl text-lg font-bold hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
          >
            <i className="ri-close-line"></i>
            إلغاء
          </button>
          <button
            onClick={completeSale}
            disabled={cart.length === 0}
            className="flex-1 bg-green-500 text-white py-4 rounded-xl text-lg font-bold disabled:bg-gray-300 hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
          >
            <i className="ri-check-line"></i>
            إتمام البيع
          </button>
        </div>
      </div>

      {/* Products Modal */}
      {showProductsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md h-[80vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">اختيار المنتجات</h3>
                <button
                  onClick={() => setShowProductsModal(false)}
                  className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"
                >
                  <i className="ri-close-line"></i>
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="p-4 border-b border-gray-200">
              <div className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="البحث عن المنتجات..."
                  className="w-full p-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <i className="ri-search-line absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
              </div>
            </div>

            {/* Categories */}
            <div className="p-4 border-b border-gray-200">
              <div className="flex gap-2 overflow-x-auto">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setActiveCategory(category.id)}
                    className={`py-2 px-4 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                      activeCategory === category.id
                        ? 'bg-indigo-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Products Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-2 gap-3">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleAddToCart(item)}
                    className="bg-gray-50 rounded-xl p-3 cursor-pointer hover:bg-gray-100 transition-colors"
                  >
                    <div className="w-full h-20 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                      <img
                        src={`https://readdy.ai/api/search-image?query=icon%2C%203D%20cartoon%2C%20$%7Bitem.name%7D%2C%20the%20icon%20should%20take%20up%2070%25%20of%20the%20frame%2C%20vibrant%20colors%20with%20soft%20gradients%2C%20minimalist%20design%2C%20smooth%20rounded%20shapes%2C%20subtle%20shading%2C%20no%20outlines%2C%20centered%20composition%2C%20isolated%20on%20white%20background%2C%20playful%20and%20friendly%20aesthetic%2C%20isometric%20perspective%2C%20high%20detail%20quality%2C%20clean%20and%20modern%20look%2C%20single%20object%20focus&width=200&height=200&seq=${item.id}&orientation=squarish`}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <h4 className="font-bold text-sm text-gray-800 mb-1 text-center">{item.name}</h4>
                    <p className="text-xs text-gray-500 text-center">{item.weight}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer with Done Button */}
            <div className="p-4 border-t border-gray-200">
              <button
                onClick={() => setShowProductsModal(false)}
                className="w-full bg-green-500 text-white py-3 rounded-xl font-bold hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
              >
                <i className="ri-check-line"></i>
                تم
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Quantity Modal with Custom Input */}
      {showQuantityModal && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            {/* Product Info */}
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-xl mx-auto mb-4 overflow-hidden">
                <img
                  src={`https://readdy.ai/api/search-image?query=icon%2C%203D%20cartoon%2C%20$%7BselectedItem.name%7D%2C%20the%20icon%20should%20take%20up%2070%25%20of%20the%20frame%2C%20vibrant%20colors%20with%20soft%20gradients%2C%20minimalist%20design%2C%20smooth%20rounded%20shapes%2C%20subtle%20shading%2C%20no%20outlines%2C%20centered%20composition%2C%20isolated%20on%20white%20background%2C%20playful%20and%20friendly%20aesthetic%2C%20isometric%20perspective%2C%20high%20detail%20quality%2C%20clean%20and%20modern%20look%2C%20single%20object%20focus&width=200&height=200&seq=${selectedItem.id}&orientation=squarish`}
                  alt={selectedItem.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-lg font-bold text-gray-800">{selectedItem.name}</h3>
              {selectedItem.weight && (
                <p className="text-gray-600">{selectedItem.weight}</p>
              )}
              {selectedItem.product_code && (
                <p className="text-sm text-blue-600">رقم الصنف: {selectedItem.product_code}</p>
              )}
            </div>

            {/* Packaging Info */}
            {selectedItem.units_per_carton && (
              <div className="bg-blue-50 rounded-lg p-3 mb-6 text-center">
                <p className="text-sm text-blue-800 font-bold">معلومات التعبئة</p>
                <p className="text-blue-600">{selectedItem.units_per_carton} وحدة في الطرد</p>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="flex items-center justify-center mb-6">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center"
              >
                <i className="ri-subtract-line text-xl"></i>
              </button>
              <button
                onClick={handleQuantityClick}
                className="mx-6 text-2xl font-bold bg-blue-50 border-2 border-blue-200 rounded-lg px-4 py-2 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                {quantity}
              </button>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center"
              >
                <i className="ri-add-line text-xl"></i>
              </button>
            </div>

            {/* Quick Quantity Buttons - Only show carton options if available */}
            {selectedItem.units_per_carton && (
              <div className="grid grid-cols-2 gap-2 mb-6">
                <button
                  onClick={() => setQuantity(Math.round((selectedItem.units_per_carton || 1) / 2))}
                  className="py-2 px-3 bg-green-100 text-green-700 rounded-lg text-sm font-bold"
                >
                  نصف طرد
                </button>
                <button
                  onClick={() => setQuantity(selectedItem.units_per_carton || 1)}
                  className="py-2 px-3 bg-blue-100 text-blue-700 rounded-lg text-sm font-bold"
                >
                  طرد كامل
                </button>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowQuantityModal(false)}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={confirmAddToCart}
                className="flex-1 py-3 bg-green-500 text-white rounded-xl font-bold"
              >
                إضافة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Quantity Input Modal */}
      {showCustomQuantityModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-xs">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-edit-line text-2xl text-indigo-600"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-2">تحديد الكمية</h3>
              <p className="text-gray-600 text-sm">اكتب الكمية المطلوبة</p>
            </div>

            <div className="mb-6">
              <input
                type="number"
                value={customQuantityInput}
                onChange={(e) => setCustomQuantityInput(e.target.value)}
                placeholder="الكمية"
                min="1"
                className="w-full p-4 border-2 border-indigo-200 rounded-xl text-center text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                autoFocus
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    confirmCustomQuantity();
                  }
                }}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={cancelCustomQuantity}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={confirmCustomQuantity}
                disabled={!customQuantityInput || parseInt(customQuantityInput) <= 0}
                className="flex-1 py-3 bg-indigo-500 text-white rounded-xl font-bold disabled:bg-gray-300"
              >
                تأكيد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Options Modal - UPDATED WITH CAPACITOR */}
      {showInvoiceOptionsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-check-line text-4xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">تم إتمام البيع بنجاح!</h3>
              <p className="text-gray-600">اختر طريقة حفظ أو إرسال الفاتورة</p>
              {isNative() && (
                <p className="text-sm text-blue-600 mt-2">🚀 إصدار التطبيق الأصلي - ميزات محسنة!</p>
              )}
            </div>

            <div className="space-y-4">
              {/* Save Image to Gallery */}
              <button
                onClick={saveImageToDevice}
                className="w-full bg-blue-500 text-white py-4 rounded-xl text-lg font-bold flex items-center justify-center gap-3 hover:bg-blue-600 transition-colors"
              >
                <i className="ri-download-line text-xl"></i>
                <span>{isNative() ? 'حفظ الفاتورة في الجهاز' : 'حفظ الفاتورة كصورة في الاستديو'}</span>
              </button>

              {/* Send via WhatsApp */}
              <button
                onClick={sendImageViaWhatsApp}
                className="w-full bg-green-500 text-white py-4 rounded-xl text-lg font-bold flex items-center justify-center gap-3 hover:bg-green-600 transition-colors"
              >
                <i className="ri-whatsapp-line text-xl"></i>
                <span>إرسال الفاتورة على الواتساب</span>
              </button>

              {/* Show invoice */}
              <button
                onClick={() => {
                  setShowInvoiceOptionsModal(false);
                  if (completedOrderId) {
                    router.push(`/invoice/${completedOrderId}`);
                  }
                }}
                className="w-full bg-gray-500 text-white py-4 rounded-xl text-lg font-bold flex items-center justify-center gap-3 hover:bg-gray-600 transition-colors"
              >
                <i className="ri-file-list-line text-xl"></i>
                <span>عرض الفاتورة</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
