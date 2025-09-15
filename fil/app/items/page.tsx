
'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { LocalDatabase, Category, Item } from '../../lib/database';
import { triggerHaptic, isNative } from '../../lib/capacitor';

export default function Items() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [activeCategory, setActiveCategory] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [excelData, setExcelData] = useState('');
  const [importMethod, setImportMethod] = useState<'paste' | 'file'>('file');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: '',
    weight: '',
    units_per_carton: 1,
    product_code: '',
    image_url: ''
  });
  
  // Multiple selection states
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);

  const db = LocalDatabase.getInstance();

  useEffect(() => {
    setCategories(db.getCategories());
    setItems(db.getItems());
  }, []);

  const filteredItems = items.filter(item => 
    item.category_ref === activeCategory && 
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => {
    const codeA = a.product_code || '';
    const codeB = b.product_code || '';
    return codeA.localeCompare(codeB);
  });

  // Filter items by search term for item search
  const getFilteredItemsBySearch = () => {
    if (!itemSearchTerm.trim()) return [];
    
    return items.filter(item => 
      item.is_active &&
      item.name.toLowerCase().includes(itemSearchTerm.toLowerCase())
    ).sort((a, b) => {
      const codeA = a.product_code || '';
      const codeB = b.product_code || '';
      return codeA.localeCompare(codeB);
    }).slice(0, 10);
  };

  // Image handling functions
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      alert('حجم الصورة يجب أن يكون أقل من 5 ميجابايت');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string;
      setFormData({ ...formData, image_url: imageUrl });
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setFormData({ ...formData, image_url: '' });
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const handleImageClick = (item: Item) => {
    if (isMultiSelectMode) {
      toggleItemSelection(item.id);
      return;
    }
    
    // Open edit modal when clicking on image
    openEditModal(item);
  };

  const handleAddItem = async () => {
    if (!formData.name.trim()) return;

    await triggerHaptic('medium');
    const newItem: Item = {
      id: items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1,
      category_ref: activeCategory,
      name: formData.name.trim(),
      weight: formData.weight.trim(),
      units_per_carton: formData.units_per_carton,
      product_code: formData.product_code.trim(),
      image_url: formData.image_url,
      is_active: true
    };

    const updatedItems = [...items, newItem];
    setItems(updatedItems);
    db.saveItems(updatedItems);
    
    setShowAddModal(false);
    setFormData({ name: '', weight: '', units_per_carton: 1, product_code: '', image_url: '' });
  };

  const handleEditItem = async () => {
    if (!editingItem || !formData.name.trim()) return;

    await triggerHaptic('medium');
    const updatedItems = items.map(item => 
      item.id === editingItem.id 
        ? {
            ...item,
            name: formData.name.trim(),
            weight: formData.weight.trim(),
            units_per_carton: formData.units_per_carton,
            product_code: formData.product_code.trim(),
            image_url: formData.image_url
          }
        : item
    );

    setItems(updatedItems);
    db.saveItems(updatedItems);
    
    setEditingItem(null);
    setFormData({ name: '', weight: '', units_per_carton: 1, product_code: '', image_url: '' });
  };

  const toggleItemStatus = (itemId: number) => {
    const updatedItems = items.map(item => 
      item.id === itemId ? { ...item, is_active: !item.is_active } : item
    );
    setItems(updatedItems);
    db.saveItems(updatedItems);
  };

  const deleteItem = async (itemId: number) => {
    const confirmed = window.confirm('هل تريد حذف هذا المنتج نهائياً؟');
    if (!confirmed) return;

    await triggerHaptic('heavy');
    const updatedItems = items.map(item => 
      item.id === itemId ? { ...item, is_active: false } : item
    );
    setItems(updatedItems);
    db.saveItems(updatedItems);
  };

  // Multiple selection functions
  const toggleMultiSelectMode = () => {
    setIsMultiSelectMode(!isMultiSelectMode);
    setSelectedItems([]);
  };

  const toggleItemSelection = (itemId: number) => {
    if (selectedItems.includes(itemId)) {
      setSelectedItems(selectedItems.filter(id => id !== itemId));
    } else {
      setSelectedItems([...selectedItems, itemId]);
    }
  };

  const selectAllItems = () => {
    if (selectedItems.length === filteredItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredItems.map(item => item.id));
    }
  };

  const deleteSelectedItems = async () => {
    if (selectedItems.length === 0) return;
    
    const itemCount = selectedItems.length;
    if (confirm(`هل أنت متأكد من حذف ${itemCount} منتج${itemCount > 1 ? ' مختار' : ''}؟`)) {
      await triggerHaptic('heavy');
      const updatedItems = items.filter(item => !selectedItems.includes(item.id));
      setItems(updatedItems);
      db.saveItems(updatedItems);
      setSelectedItems([]);
      setIsMultiSelectMode(false);
    }
  };

  const openEditModal = async (item: Item) => {
    await triggerHaptic('light');
    setEditingItem(item);
    setFormData({
      name: item.name,
      weight: item.weight || '',
      units_per_carton: item.units_per_carton || 1,
      product_code: item.product_code || '',
      image_url: item.image_url || ''
    });
    setShowAddModal(false);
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
        // محاولة فك الترميز إذا كان مشفراً
        if (content.includes('Ã') || content.includes('â')) {
          // البيانات قد تكون مرمزة بـ ISO-8859-1 بدلاً من UTF-8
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
        setExcelData(processedContent);
      } else if (file.name.endsWith('.tsv') || file.name.endsWith('.txt')) {
        setExcelData(content);
      } else {
        const lines = content.split('\n');
        const processedLines = lines.map(line => {
          return line.replace(/[,;|]/g, '\t');
        });
        setExcelData(processedLines.join('\n'));
      }
      
      // عرض معاينة محسنة للنص العربي
      console.log('عينة من البيانات المحملة:', content.substring(0, 200));
    };
    
    // قراءة الملف بترميز UTF-8 صريح
    reader.readAsText(file, 'UTF-8');
  };

  const handleImportFromExcel = async () => {
    if (!excelData.trim()) return;

    await triggerHaptic('medium');
    const success = db.importItemsFromExcel(excelData, activeCategory);
    if (success) {
      setItems(db.getItems());
      setShowImportModal(false);
      setExcelData('');
      setImportMethod('file');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      alert('تم استيراد المنتجات بنجاح!');
    } else {
      alert('لم يتم العثور على منتجات جديدة للاستيراد');
    }
  };

  const downloadTemplate = async () => {
    await triggerHaptic('medium');
    const template = `اسم المنتج\tالوزن\tالوحدات في الطرد\tرقم الصنف
معكرونة سباغيتي\t500غ\t24\tP001
بسكويت شاي\t200غ\t12\tB001
صوص طماطم\t350مل\t6\tS001`;
    
    // إضافة BOM للتأكد من ظهور النص العربي بشكل صحيح
    const blob = new Blob(['\uFEFF' + template], { 
      type: 'text/plain;charset=utf-8' 
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `template-${categories.find(c => c.id === activeCategory)?.name || 'products'}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm p-4">
        <div className="flex items-center justify-between">
          <Link href="/">
            <i className="ri-arrow-right-line text-2xl text-gray-600"></i>
          </Link>
          <h1 className="text-lg font-bold text-gray-800">إدارة الأصناف</h1>
          <div className="flex gap-2">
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
            <button
              onClick={() => setShowImportModal(true)}
              className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center"
            >
              <i className="ri-file-excel-line text-xl"></i>
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="w-10 h-10 bg-blue-500 text-white rounded-full flex items-center justify-center"
            >
              <i className="ri-add-line text-xl"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Multi-select toolbar */}
      {isMultiSelectMode && (
        <div className="bg-purple-50 border-b border-purple-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={selectAllItems}
                className="flex items-center gap-2 px-3 py-2 bg-purple-100 text-purple-700 rounded-lg font-bold text-sm"
              >
                <i className="ri-checkbox-line"></i>
                {selectedItems.length === filteredItems.length ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
              </button>
              <span className="text-purple-700 font-bold">
                {selectedItems.length} من {filteredItems.length} محدد
              </span>
            </div>
            
            {selectedItems.length > 0 && (
              <button
                onClick={deleteSelectedItems}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-bold text-sm hover:bg-red-600 transition-colors"
              >
                <i className="ri-delete-bin-line"></i>
                حذف المحدد ({selectedItems.length})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="p-4">
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="البحث عن المنتجات..."
            className="w-full p-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <i className="ri-search-line absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="px-4 mb-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => {
                setActiveCategory(category.id);
                setSelectedItems([]);
              }}
              className={`px-4 py-2 rounded-full whitespace-nowrap font-bold transition-colors ${
                activeCategory === category.id
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Items List */}
      <div className="px-4 pb-6">
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div 
              key={item.id} 
              className={`bg-white rounded-xl p-4 shadow-sm transition-all ${
                !item.is_active ? 'opacity-50' : ''
              } ${
                isMultiSelectMode && selectedItems.includes(item.id) 
                  ? 'ring-2 ring-purple-500 bg-purple-50' 
                  : ''
              }`}
            >
              <div className="flex items-center justify-between">
                {/* Selection checkbox in multi-select mode */}
                {isMultiSelectMode && (
                  <div 
                    onClick={() => toggleItemSelection(item.id)}
                    className="w-6 h-6 flex items-center justify-center cursor-pointer"
                  >
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      selectedItems.includes(item.id)
                        ? 'bg-purple-500 border-purple-500'
                        : 'border-gray-300'
                    }`}>
                      {selectedItems.includes(item.id) && (
                        <i className="ri-check-line text-white text-sm"></i>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 flex-1">
                  <div 
                    onClick={() => handleImageClick(item)} 
                    className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-lg flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-300 transition-all relative group"
                  >
                    {item.image_url ? (
                      <>
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                        {!isMultiSelectMode && (
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all flex items-center justify-center">
                            <i className="ri-camera-line text-white opacity-0 group-hover:opacity-100 transition-opacity"></i>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <img
                          src={`https://readdy.ai/api/search-image?query=icon%2C%203D%20cartoon%2C%20$%7Bitem.name%7D%2C%20the%20icon%20should%20take%20up%2070%25%20of%20the%20frame%2C%20vibrant%20colors%20with%20soft%20gradients%2C%20minimalist%20design%2C%20smooth%20rounded%20shapes%2C%20subtle%20shading%2C%20no%20outlines%2C%20centered%20composition%2C%20isolated%20on%20white%20background%2C%20playful%20and%20friendly%20aesthetic%2C%20isometric%20perspective%2C%20high%20detail%20quality%2C%20clean%20and%20modern%20look%2C%20single%20object%20focus&width=200&height=200&seq=${item.id}&orientation=squarish`}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                        {!isMultiSelectMode && (
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all flex items-center justify-center">
                            <i className="ri-camera-line text-white opacity-0 group-hover:opacity-100 transition-opacity"></i>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">{item.name}</h3>
                    <p className="text-sm text-gray-600">{item.weight}</p>
                    <div className="flex items-center gap-4">
                      <p className="text-xs text-gray-500">التعبئة: {item.units_per_carton} وحدة/طرد</p>
                      {item.product_code && (
                        <p className="text-xs text-blue-600">#{item.product_code}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action buttons - hide in multi-select mode */}
                {!isMultiSelectMode && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(item)}
                      className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600"
                    >
                      <i className="ri-edit-line"></i>
                    </button>
                    <button
                      onClick={() => toggleItemStatus(item.id)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        item.is_active 
                          ? 'bg-red-100 text-red-600' 
                          : 'bg-green-100 text-green-600'
                      }`}
                    >
                      <i className={item.is_active ? 'ri-eye-off-line' : 'ri-eye-line'}></i>
                    </button>
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-600 hover:bg-red-200 transition-colors"
                    >
                      <i className="ri-delete-bin-line"></i>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Enhanced Add/Edit Modal with Image Upload */}
      {(showAddModal || editingItem) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-center mb-4">
              {editingItem ? 'تعديل المنتج' : 'إضافة منتج جديد'}
            </h3>
            
            {/* Image Upload Section */}
            <div className="mb-6">
              <label className="block text-sm font-bold text-gray-700 mb-2">صورة المنتج</label>
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-300">
                  {formData.image_url ? (
                    <img
                      src={formData.image_url}
                      alt="معاينة"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <i className="ri-image-line text-2xl text-gray-400"></i>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="block w-full py-2 px-3 bg-blue-500 text-white rounded-lg text-center font-bold cursor-pointer hover:bg-blue-600 transition-colors mb-2"
                  >
                    <i className="ri-upload-line ml-1"></i>
                    تحميل صورة
                  </label>
                  {formData.image_url && (
                    <button
                      type="button"
                      onClick={removeImage}
                      className="block w-full py-1 px-3 bg-red-100 text-red-600 rounded-lg text-center text-sm font-bold hover:bg-red-200 transition-colors"
                    >
                      <i className="ri-delete-bin-line ml-1"></i>
                      إزالة الصورة
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                الحد الأقصى: 5 ميجابايت • الصيغ المدعومة: JPG, PNG, GIF
              </p>
            </div>
            
            <div className="space-y-4">
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="اسم المنتج"
                className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              
              <input
                type="text"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                placeholder="الوزن (مثال: 500غ)"
                className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              
              <input
                type="number"
                value={formData.units_per_carton}
                onChange={(e) => setFormData({ ...formData, units_per_carton: parseInt(e.target.value) || 1 })}
                placeholder="عدد الوحدات في الطرد"
                min="1"
                className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <input
                type="text"
                value={formData.product_code}
                onChange={(e) => setFormData({ ...formData, product_code: e.target.value })}
                placeholder="رقم الصنف (اختياري)"
                className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setEditingItem(null);
                  setFormData({ name: '', weight: '', units_per_carton: 1, product_code: '', image_url: '' });
                }}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={editingItem ? handleEditItem : handleAddItem}
                disabled={!formData.name.trim()}
                className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-bold disabled:bg-gray-300"
              >
                {editingItem ? 'حفظ' : 'إضافة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-center mb-4">استيراد المنتجات</h3>
            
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

            {/* تعليمات محسنة للخطوط */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <p className="text-sm font-bold text-green-800 mb-2">نصائح مهمة للنص العربي:</p>
              <div className="text-xs text-green-700 space-y-1">
                <p>• استخدم خط <strong>Tahoma</strong> أو <strong>Arial Unicode MS</strong></p>
                <p>• احفظ الملف بصيغة <strong>CSV (UTF-8)</strong></p>
                <p>• تأكد من اتجاه النص من اليمين لليسار</p>
                <p>• تجنب الخطوط الغريبة أو المزخرفة</p>
              </div>
            </div>

            {/* Enhanced Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm font-bold text-blue-800 mb-2">خطوات الاستيراد المحسنة:</p>
              <div className="text-xs text-blue-700 space-y-1">
                <p><strong>1. في إكسل:</strong> حدد النصوص واختر خط Tahoma</p>
                <p><strong>2. الحفظ:</strong> File → Save As → CSV (UTF-8)</p>
                <p><strong>3. التحميل:</strong> ارفع الملف المحفوظ هنا</p>
                <p><strong>4. التأكد:</strong> راجع المعاينة قبل الاستيراد</p>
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
                
                {excelData && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm font-bold text-green-800">تم تحميل الملف ✓</p>
                    <p className="text-xs text-green-700">
                      عدد الأسطر: {excelData.split('\n').filter(line => line.trim()).length}
                    </p>
                    {/* معاينة البيانات */}
                    <div className="mt-2 p-2 bg-white rounded text-xs font-mono max-h-20 overflow-y-auto">
                      {excelData.split('\n').slice(0, 3).map((line, idx) => (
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
                    <p className="font-bold mb-1">طريقة النسخ من إكسل:</p>
                    <p>1. حدد البيانات في إكسل (4 أعمدة)</p>
                    <p>2. اضغط Ctrl+C للنسخ</p>
                    <p>3. الصق هنا بـ Ctrl+V</p>
                  </div>
                </div>
                
                <textarea
                  value={excelData}
                  onChange={(e) => setExcelData(e.target.value)}
                  placeholder="الصق البيانات هنا...
مثال:
معكرونة سباغيتي	500غ	24	P001
بسكويت شاي	200غ	12	B001"
                  rows={8}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
                
                {excelData && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                    <p className="text-xs text-blue-700">
                      تم لصق {excelData.split('\n').filter(line => line.trim()).length} سطر
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <p className="text-xs text-orange-800 font-bold">
                سيتم الاستيراد في فئة: {categories.find(c => c.id === activeCategory)?.name}
              </p>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setExcelData('');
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
                onClick={handleImportFromExcel}
                disabled={!excelData.trim()}
                className="flex-1 py-3 bg-green-500 text-white rounded-xl font-bold disabled:bg-gray-300 flex items-center justify-center gap-2"
              >
                <i className="ri-upload-line"></i>
                استيراد
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
