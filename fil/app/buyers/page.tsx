'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { LocalDatabase, Buyer, Order, OrderItem } from '../../lib/database';
import { triggerHaptic, isNative } from '../../lib/capacitor';

export default function BuyersPage() {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBuyerOrdersModal, setShowBuyerOrdersModal] = useState(false);
  const [selectedBuyerOrders, setSelectedBuyerOrders] = useState<Order[]>([]);
  const [selectedBuyerName, setSelectedBuyerName] = useState('');
  const [editingBuyer, setEditingBuyer] = useState<Buyer | null>(null);
  const [newBuyer, setNewBuyer] = useState({ name: '', phone: '', address: '' });
  const [importData, setImportData] = useState('');
  const [importMethod, setImportMethod] = useState<'paste' | 'file'>('file');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Multiple selection states
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedBuyers, setSelectedBuyers] = useState<number[]>([]);

  const db = LocalDatabase.getInstance();

  useEffect(() => {
    setBuyers(db.getBuyers());
    setOrders(db.getOrders());
    setOrderItems(db.getOrderItems());
  }, []);

  const filteredBuyers = buyers.filter(buyer =>
    buyer.is_active &&
    buyer.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Multiple selection functions
  const toggleMultiSelectMode = () => {
    setIsMultiSelectMode(!isMultiSelectMode);
    setSelectedBuyers([]);
  };

  const toggleBuyerSelection = (buyerId: number) => {
    if (selectedBuyers.includes(buyerId)) {
      setSelectedBuyers(selectedBuyers.filter(id => id !== buyerId));
    } else {
      setSelectedBuyers([...selectedBuyers, buyerId]);
    }
  };

  const selectAllBuyers = () => {
    if (selectedBuyers.length === filteredBuyers.length) {
      setSelectedBuyers([]);
    } else {
      setSelectedBuyers(filteredBuyers.map(buyer => buyer.id));
    }
  };

  const deleteSelectedBuyers = () => {
    if (selectedBuyers.length === 0) return;
    
    const buyerCount = selectedBuyers.length;
    if (confirm(`هل أنت متأكد من حذف ${buyerCount} مشتري${buyerCount > 1 ? ' مختار' : ''}؟`)) {
      const updatedBuyers = buyers.map(b => 
        selectedBuyers.includes(b.id) ? { ...b, is_active: false } : b
      );
      setBuyers(updatedBuyers);
      db.saveBuyers(updatedBuyers);
      setSelectedBuyers([]);
      setIsMultiSelectMode(false);
    }
  };

  const getBuyerOrdersCount = (buyerName: string) => {
    return orders.filter(order => order.buyer_name === buyerName).length;
  };

  const showBuyerOrders = (buyer: Buyer) => {
    const buyerOrders = orders.filter(order => order.buyer_name === buyer.name)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    setSelectedBuyerOrders(buyerOrders);
    setSelectedBuyerName(buyer.name);
    setShowBuyerOrdersModal(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const getOrderItemsCount = (orderId: number) => {
    return orderItems.filter(item => item.order_ref === orderId).length;
  };

  const handleAddBuyer = async () => {
    if (!newBuyer.name.trim()) return;

    await triggerHaptic('medium');
    const newBuyerData: Buyer = {
      id: buyers.length > 0 ? Math.max(...buyers.map(b => b.id)) + 1 : 1,
      name: newBuyer.name.trim(),
      phone: newBuyer.phone.trim() || undefined,
      address: newBuyer.address.trim() || undefined,
      created_at: new Date().toISOString(),
      is_active: true
    };

    const updatedBuyers = [...buyers, newBuyerData];
    setBuyers(updatedBuyers);
    db.saveBuyers(updatedBuyers);

    setNewBuyer({ name: '', phone: '', address: '' });
    setShowAddModal(false);
  };

  const handleEditBuyer = async () => {
    if (!editingBuyer || !newBuyer.name.trim()) return;

    await triggerHaptic('medium');
    const updatedBuyers = buyers.map(buyer =>
      buyer.id === editingBuyer.id
        ? {
            ...buyer,
            name: newBuyer.name.trim(),
            phone: newBuyer.phone.trim() || undefined,
            address: newBuyer.address.trim() || undefined
          }
        : buyer
    );

    setBuyers(updatedBuyers);
    db.saveBuyers(updatedBuyers);
    
    setShowEditModal(false);
    setEditingBuyer(null);
    setNewBuyer({ name: '', phone: '', address: '' });
  };

  const handleDeleteBuyer = async (id: number) => {
    if (confirm('هل أنت متأكد من حذف هذا المشتري؟')) {
      await triggerHaptic('heavy');
      const updatedBuyers = buyers.map(b => 
        b.id === id ? { ...b, is_active: false } : b
      );
      setBuyers(updatedBuyers);
      db.saveBuyers(updatedBuyers);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      let content = e.target?.result as string;
      
      // إزالة BOM إن وجد
      if (content.charCodeAt(0) === 0xFEFF) {
        content = content.substr(1);
      }
      
      // معالجة محسنة للترميز العربي
      try {
        if (content.includes('Ã') || content.includes('â')) {
          const uint8Array = new Uint8Array(content.split('').map(char => char.charCodeAt(0)));
          const decoder = new TextDecoder('utf-8');
          content = decoder.decode(uint8Array);
        }
      } catch (error) {
        console.log('استخدام الترميز الافتراضي');
      }
      
      // التحقق من نوع الملف ومعالجته
      if (file.name.endsWith('.csv')) {
        const processedContent = content.replace(/,/g, '\t');
        setImportData(processedContent);
      } else if (file.name.endsWith('.tsv') || file.name.endsWith('.txt')) {
        setImportData(content);
      } else {
        const lines = content.split('\n');
        const processedLines = lines.map(line => {
          return line.replace(/[,;|]/g, '\t');
        });
        setImportData(processedLines.join('\n'));
      }
    };
    
    reader.readAsText(file, 'UTF-8');
  };

  const importFromExcel = () => {
    if (!importData.trim()) return;

    try {
      const lines = importData.trim().split('\n');
      const newBuyers: Buyer[] = [];
      let nextId = buyers.length > 0 ? Math.max(...buyers.map(b => b.id)) + 1 : 1;

      lines.forEach(line => {
        const parts = line.split('\t').map(p => p.trim());
        if (parts[0]) {
          const buyerName = parts[0];
          const buyerPhone = parts[1] || '';
          const buyerAddress = parts[2] || '';

          // Check if buyer already exists
          const exists = buyers.some(b => b.name.toLowerCase() === buyerName.toLowerCase() && b.is_active);
          
          if (!exists) {
            newBuyers.push({
              id: nextId++,
              name: buyerName,
              phone: buyerPhone || undefined,
              address: buyerAddress || undefined,
              created_at: new Date().toISOString(),
              is_active: true
            });
          }
        }
      });

      if (newBuyers.length > 0) {
        const updatedBuyers = [...buyers, ...newBuyers];
        setBuyers(updatedBuyers);
        db.saveBuyers(updatedBuyers);
        alert(`تم إضافة ${newBuyers.length} مشتري جديد`);
      } else {
        alert('لم يتم العثور على بيانات جديدة للإضافة');
      }

      setImportData('');
      setShowImportModal(false);
      setImportMethod('file');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      alert('خطأ في تنسيق البيانات، يرجى التحقق من الصيغة');
    }
  };

  const downloadTemplate = () => {
    const template = `اسم المشتري\tرقم الهاتف\tالعنوان
أحمد علي\t0501234567\tالرياض
محمد سالم\t0551234567\tجدة
سارة أحمد\t0561234567\tالدمام`;
    
    const blob = new Blob(['\uFEFF' + template], { 
      type: 'text/plain;charset=utf-8' 
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template-buyers.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportBuyers = () => {
    const activeNames = buyers.filter(b => b.is_active).map(b => 
      `${b.name}\t${b.phone || ''}\t${b.address || ''}`
    ).join('\n');
    
    const blob = new Blob([activeNames], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `buyers-${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm p-4">
        <div className="flex items-center justify-between">
          <Link href="/">
            <i className="ri-arrow-right-line text-2xl text-gray-600"></i>
          </Link>
          <h1 className="text-lg font-bold text-gray-800">المشترين</h1>
          <button
            onClick={toggleMultiSelectMode}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isMultiSelectMode 
                ? 'bg-red-500 text-white' 
                : 'bg-purple-500 text-white'
            }`}
          >
            <i className={isMultiSelectMode ? 'ri-close-line text-xl' : 'ri-checkbox-multiple-line text-xl'}></i>
          </button>
        </div>
      </div>

      {/* Multi-select toolbar */}
      {isMultiSelectMode && (
        <div className="bg-purple-50 border-b border-purple-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={selectAllBuyers}
                className="flex items-center gap-2 px-3 py-2 bg-purple-100 text-purple-700 rounded-lg font-bold text-sm"
              >
                <i className="ri-checkbox-line"></i>
                {selectedBuyers.length === filteredBuyers.length ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
              </button>
              <span className="text-purple-700 font-bold">
                {selectedBuyers.length} من {filteredBuyers.length} محدد
              </span>
            </div>
            
            {selectedBuyers.length > 0 && (
              <button
                onClick={deleteSelectedBuyers}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-bold text-sm hover:bg-red-600 transition-colors"
              >
                <i className="ri-delete-bin-line"></i>
                حذف المحدد ({selectedBuyers.length})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="p-4">
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex-1 bg-green-500 text-white py-3 rounded-xl font-bold hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
          >
            <i className="ri-add-line"></i>
            إضافة مشتري
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex-1 bg-blue-500 text-white py-3 rounded-xl font-bold hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
          >
            <i className="ri-file-excel-line"></i>
            استيراد من إكسل
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="البحث عن المشترين..."
            className="w-full p-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <i className="ri-search-line absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
        </div>

        {/* Export Button */}
        {buyers.filter(b => b.is_active).length > 0 && (
          <button
            onClick={exportBuyers}
            className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 mb-4"
          >
            <i className="ri-download-line"></i>
            تصدير قائمة المشترين
          </button>
        )}
      </div>

      {/* Buyers List */}
      <div className="px-4 pb-6">
        {filteredBuyers.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-team-line text-4xl text-gray-400"></i>
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">لا توجد مشترين</h3>
            <p className="text-gray-600">ابدأ بإضافة المشترين لتسهيل عمليات البيع</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBuyers.map((buyer) => (
              <div 
                key={buyer.id} 
                className={`bg-white rounded-xl p-4 shadow-sm transition-all ${
                  isMultiSelectMode && selectedBuyers.includes(buyer.id) 
                    ? 'ring-2 ring-purple-500 bg-purple-50' 
                    : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  {/* Selection checkbox in multi-select mode */}
                  {isMultiSelectMode && (
                    <div 
                      onClick={() => toggleBuyerSelection(buyer.id)}
                      className="w-6 h-6 flex items-center justify-center cursor-pointer"
                    >
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                        selectedBuyers.includes(buyer.id)
                          ? 'bg-purple-500 border-purple-500'
                          : 'border-gray-300'
                      }`}>
                        {selectedBuyers.includes(buyer.id) && (
                          <i className="ri-check-line text-white text-sm"></i>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                      <i className="ri-user-line text-xl text-orange-600"></i>
                    </div>
                    <div 
                      onClick={() => !isMultiSelectMode && showBuyerOrders(buyer)}
                      className={`flex-1 ${!isMultiSelectMode ? 'cursor-pointer hover:bg-gray-50 rounded p-2 -m-2' : ''}`}
                    >
                      <h3 className="font-bold text-gray-800">{buyer.name}</h3>
                      {buyer.phone && (
                        <p className="text-sm text-gray-600" dir="ltr">{buyer.phone}</p>
                      )}
                      {buyer.address && (
                        <p className="text-xs text-gray-500">{buyer.address}</p>
                      )}
                      <p className="text-xs text-blue-600 font-bold mt-1">
                        {getBuyerOrdersCount(buyer.name)} فاتورة سابقة
                      </p>
                    </div>
                  </div>
                  
                  {/* Action buttons - hide in multi-select mode */}
                  {!isMultiSelectMode && (
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/new-sale?buyer=${encodeURIComponent(buyer.name)}`}
                        className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600 hover:bg-green-200 transition-colors"
                      >
                        <i className="ri-shopping-cart-line"></i>
                      </Link>
                      <button
                        onClick={() => openEditModal(buyer)}
                        className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 hover:bg-blue-200 transition-colors"
                      >
                        <i className="ri-edit-line"></i>
                      </button>
                      <button
                        onClick={() => deleteBuyer(buyer.id)}
                        className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-red-600 hover:bg-red-200 transition-colors"
                      >
                        <i className="ri-delete-bin-line"></i>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Enhanced Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-center mb-4">استيراد المشترين</h3>
            
            {/* Import Method Selection */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setImportMethod('file')}
                className={`flex-1 py-2 px-3 rounded-lg font-bold text-sm transition-colors ${
                  importMethod === 'file'
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <i className="ri-upload-line ml-1"></i>
                تحميل ملف
              </button>
              <button
                onClick={() => setImportMethod('paste')}
                className={`flex-1 py-2 px-3 rounded-lg font-bold text-sm transition-colors ${
                  importMethod === 'paste'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <i className="ri-clipboard-line ml-1"></i>
                نسخ ولصق
              </button>
            </div>

            {/* Template Download */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-yellow-800">نموذج إكسل</p>
                  <p className="text-xs text-yellow-700">حمل النموذج واملأه بالبيانات</p>
                </div>
                <button
                  onClick={downloadTemplate}
                  className="bg-yellow-500 text-white px-3 py-2 rounded-lg text-sm font-bold hover:bg-yellow-600 transition-colors"
                >
                  <i className="ri-download-line ml-1"></i>
                  تحميل
                </button>
              </div>
            </div>

            {importMethod === 'file' ? (
              // File Upload Method
              <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileUpload}
                    accept=".txt,.csv,.tsv,.xls,.xlsx"
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer flex flex-col items-center gap-3"
                  >
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <i className="ri-upload-cloud-line text-2xl text-green-600"></i>
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">اختر ملف البيانات</p>
                      <p className="text-sm text-gray-600">أو اسحب الملف هنا</p>
                      <p className="text-xs text-gray-500 mt-1">الصيغ المدعومة: .txt, .csv, .tsv, .xlsx</p>
                    </div>
                  </label>
                </div>
                
                {importData && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm font-bold text-green-800">تم تحميل الملف ✓</p>
                    <p className="text-xs text-green-700">
                      عدد الأسطر: {importData.split('\n').filter(line => line.trim()).length}
                    </p>
                    <div className="mt-2 p-2 bg-white rounded text-xs font-mono max-h-20 overflow-y-auto">
                      {importData.split('\n').slice(0, 3).map((line, idx) => (
                        <div key={idx} className="text-gray-600 truncate">
                          {line.trim() || '(سطر فارغ)'}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Paste Method
              <div className="space-y-4">
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-2">
                    انسخ البيانات من إكسل والصقها هنا
                  </p>
                  <div className="bg-gray-50 p-3 rounded-lg text-xs">
                    <p className="font-bold mb-1">تنسيق البيانات:</p>
                    <p>الاسم [Tab] الهاتف [Tab] العنوان</p>
                    <p className="text-gray-500 mt-1">مثال:</p>
                    <p className="font-mono" dir="ltr">Ahmad Ali	0501234567	Riyadh</p>
                  </div>
                </div>
                
                <textarea
                  value={importData}
                  onChange={(e) => setImportData(e.target.value)}
                  placeholder="الصق البيانات هنا...
مثال:
أحمد علي	0501234567	الرياض
محمد سالم	0551234567	جدة"
                  rows={8}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
                
                {importData && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                    <p className="text-xs text-blue-700">
                      تم لصق {importData.split('\n').filter(line => line.trim()).length} سطر
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportData('');
                  setImportMethod('file');
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={importFromExcel}
                disabled={!importData.trim()}
                className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-bold disabled:bg-gray-300 flex items-center justify-center gap-2"
              >
                <i className="ri-upload-line"></i>
                استيراد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Buyer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-center mb-4">إضافة مشتري جديد</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">اسم المشتري *</label>
                <input
                  type="text"
                  value={newBuyer.name}
                  onChange={(e) => setNewBuyer({...newBuyer, name: e.target.value})}
                  placeholder="اسم المشتري"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
                  autoFocus
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
                <input
                  type="tel"
                  value={newBuyer.phone}
                  onChange={(e) => setNewBuyer({...newBuyer, phone: e.target.value})}
                  placeholder="رقم الهاتف (اختياري)"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
                  dir="ltr"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">العنوان</label>
                <input
                  type="text"
                  value={newBuyer.address}
                  onChange={(e) => setNewBuyer({...newBuyer, address: e.target.value})}
                  placeholder="العنوان (اختياري)"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={addBuyer}
                disabled={!newBuyer.name.trim()}
                className="flex-1 py-3 bg-green-500 text-white rounded-xl font-bold disabled:bg-gray-300"
              >
                إضافة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Buyer Modal */}
      {showEditModal && editingBuyer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-center mb-4">تعديل بيانات المشتري</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">اسم المشتري *</label>
                <input
                  type="text"
                  value={newBuyer.name}
                  onChange={(e) => setNewBuyer({...newBuyer, name: e.target.value})}
                  placeholder="اسم المشتري"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
                <input
                  type="tel"
                  value={newBuyer.phone}
                  onChange={(e) => setNewBuyer({...newBuyer, phone: e.target.value})}
                  placeholder="رقم الهاتف (اختياري)"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  dir="ltr"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">العنوان</label>
                <input
                  type="text"
                  value={newBuyer.address}
                  onChange={(e) => setNewBuyer({...newBuyer, address: e.target.value})}
                  placeholder="العنوان (اختياري)"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingBuyer(null);
                  setNewBuyer({ name: '', phone: '', address: '' });
                }}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={handleEditBuyer}
                disabled={!newBuyer.name.trim()}
                className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-bold disabled:bg-gray-300"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Buyer Orders Modal */}
      {showBuyerOrdersModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">فواتير {selectedBuyerName}</h3>
              <button
                onClick={() => setShowBuyerOrdersModal(false)}
                className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"
              >
                <i className="ri-close-line"></i>
              </button>
            </div>
            
            {selectedBuyerOrders.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
                  <i className="ri-file-text-line text-2xl text-gray-400"></i>
                </div>
                <p className="text-gray-600">لا توجد فواتير لهذا المشتري</p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedBuyerOrders.map((order) => (
                  <div key={order.id} className="bg-gray-50 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-bold text-gray-800">فاتورة #{order.id}</p>
                        <p className="text-sm text-gray-600" suppressHydrationWarning={true}>
                          {formatDate(order.created_at)}
                        </p>
                        <div className="flex items-center gap-3 mt-1">
                          <p className="text-xs text-blue-600 font-bold">
                            {getOrderItemsCount(order.id)} منتج
                          </p>
                          <p className="text-xs text-green-600 font-bold">
                            إجمالي: {order.total}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/invoice/${order.id}`}
                        className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 hover:bg-blue-200 transition-colors"
                      >
                        <i className="ri-eye-line"></i>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}