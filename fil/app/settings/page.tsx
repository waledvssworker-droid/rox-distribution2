
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LocalDatabase } from '../../lib/database';

export default function SettingsPage() {
  const [settings, setSettings] = useState({ language: 'ar', default_whatsapp_number: '' });
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showImageUploadModal, setShowImageUploadModal] = useState(false);
  const [tempWhatsApp, setTempWhatsApp] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadResults, setUploadResults] = useState({ success: 0, failed: 0, total: 0 });
  const [isUploading, setIsUploading] = useState(false);
  const [itemsWithImages, setItemsWithImages] = useState(0);
  const [itemsWithoutImages, setItemsWithoutImages] = useState(0);

  const db = LocalDatabase.getInstance();

  useEffect(() => {
    const currentSettings = db.getSettings();
    setSettings({
      language: currentSettings.language || 'ar',
      default_whatsapp_number: currentSettings.default_whatsapp_number || ''
    });
    setTempWhatsApp(currentSettings.default_whatsapp_number || '');
    
    // Calculate image statistics
    calculateImageStats();
  }, []);

  const calculateImageStats = () => {
    const items = db.getItems();
    const withImages = items.filter(item => item.image_url && item.image_url.trim() !== '').length;
    const withoutImages = items.filter(item => !item.image_url || item.image_url.trim() === '').length;
    
    setItemsWithImages(withImages);
    setItemsWithoutImages(withoutImages);
  };

  const resetData = () => {
    db.forceReseedData();
    setShowResetModal(false);
    calculateImageStats();
    
    // Show success message
    const notification = document.createElement('div');
    notification.innerHTML = `
      <div style="position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 20px 30px; border-radius: 15px; box-shadow: 0 8px 25px rgba(0,0,0,0.15); z-index: 10000; font-family: Arial, sans-serif; text-align: center; max-width: 90vw;">
        <div style="font-weight: bold; margin-bottom: 8px; font-size: 16px;">✅ تم إعادة تعيين البيانات بنجاح!</div>
        <div style="font-size: 13px; opacity: 0.95;">تم استعادة جميع البيانات الافتراضية</div>
      </div>
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 4000);
  };

  const saveWhatsApp = () => {
    const currentSettings = db.getSettings();
    const updatedSettings = {
      ...currentSettings,
      default_whatsapp_number: tempWhatsApp
    };
    db.saveSettings(updatedSettings);
    setSettings(prev => ({ ...prev, default_whatsapp_number: tempWhatsApp }));
    setShowWhatsAppModal(false);
    
    // Show success message
    const notification = document.createElement('div');
    notification.innerHTML = `
      <div style="position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 20px 30px; border-radius: 15px; box-shadow: 0 8px 25px rgba(0,0,0,0.15); z-index: 10000; font-family: Arial, sans-serif; text-align: center; max-width: 90vw;">
        <div style="font-weight: bold; margin-bottom: 8px; font-size: 16px;">✅ تم حفظ رقم الواتساب!</div>
        <div style="font-size: 13px; opacity: 0.95;">سيتم استخدامه في مشاركة الفواتير</div>
      </div>
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadStatus('بدء رفع الصور...');
    setUploadResults({ success: 0, failed: 0, total: files.length });

    const items = db.getItems();
    let successCount = 0;
    let failedCount = 0;
    let updatedItems = [...items]; // نسخة من المصفوفة للتحديث

    // معالجة الصور واحدة تلو الأخرى بدلاً من جميعها معاً
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileName = file.name;
      const fileNameWithoutExt = fileName.replace(/\.[^/.]+$/, '');
      
      setUploadStatus(`معالجة: ${fileName} (${i + 1}/${files.length})`);
      
      try {
        // البحث عن المنتج المطابق لاسم الملف
        const matchingItemIndex = updatedItems.findIndex(item => 
          item.product_code && item.product_code.toLowerCase() === fileNameWithoutExt.toLowerCase()
        );

        if (matchingItemIndex !== -1) {
          // تحويل الملف إلى data URL
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve(reader.result as string);
            };
            reader.onerror = () => {
              reject(new Error('فشل في قراءة الملف'));
            };
            reader.readAsDataURL(file);
          });
          
          // تحديث المنتج في المصفوفة المحلية
          updatedItems[matchingItemIndex] = {
            ...updatedItems[matchingItemIndex],
            image_url: dataUrl
          };
          
          successCount++;
          console.log(`✅ تم ربط الصورة بالمنتج: ${updatedItems[matchingItemIndex].name}`);
        } else {
          failedCount++;
          console.log(`❌ لم يتم العثور على منتج برمز: ${fileNameWithoutExt}`);
        }
      } catch (error) {
        failedCount++;
        console.error(`❌ خطأ في معالجة ${fileName}:`, error);
      }

      // تحديث شريط التقدم
      const progress = Math.round(((i + 1) / files.length) * 100);
      setUploadProgress(progress);
      setUploadResults({ success: successCount, failed: failedCount, total: files.length });
      
      // توقف قصير للسماح للواجهة بالتحديث
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // حفظ جميع التحديثات مرة واحدة في النهاية
    db.saveItems(updatedItems);
    
    setUploadStatus(`تم الانتهاء - نجح: ${successCount} • فشل: ${failedCount}`);
    setIsUploading(false);
    calculateImageStats();

    // إظهار النتيجة النهائية
    setTimeout(() => {
      const notification = document.createElement('div');
      notification.innerHTML = `
        <div style="position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 20px 30px; border-radius: 15px; box-shadow: 0 8px 25px rgba(0,0,0,0.15); z-index: 10000; font-family: Arial, sans-serif; text-align: center; max-width: 90vw;">
          <div style="font-weight: bold; margin-bottom: 8px; font-size: 16px;">✅ تم رفع الصور بنجاح!</div>
          <div style="font-size: 13px; opacity: 0.95; margin-bottom: 8px;">نجح: ${successCount} • فشل: ${failedCount}</div>
          <div style="font-size: 11px; opacity: 0.9;">تم ربط الصور بالمنتجات تلقائياً حسب رمز المنتج</div>
        </div>
      `;
      document.body.appendChild(notification);
      setTimeout(() => notification.remove(), 6000);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-6 fixed top-0 w-full z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-arrow-right-line text-xl"></i>
            </Link>
            <div>
              <h1 className="text-xl font-bold">الإعدادات</h1>
              <p className="text-sm opacity-80">إدارة إعدادات التطبيق</p>
            </div>
          </div>
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <i className="ri-settings-3-line text-2xl"></i>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="pt-32 pb-24 px-4">
        <div className="max-w-md mx-auto space-y-4">
          
          {/* WhatsApp Settings */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
                <i className="ri-whatsapp-line text-white text-xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">واتساب</h3>
                <p className="text-sm text-gray-600">رقم الواتساب الافتراضي</p>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-xl p-4 mb-4">
              <p className="text-sm text-gray-700">
                {settings.default_whatsapp_number || 'لم يتم تحديد رقم'}
              </p>
            </div>
            
            <button
              onClick={() => setShowWhatsAppModal(true)}
              className="w-full bg-green-500 text-white py-3 rounded-xl font-bold"
            >
              تحديث الرقم
            </button>
          </div>

          {/* Product Images Section */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                <i className="ri-image-line text-white text-xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">صور المنتجات</h3>
                <p className="text-sm text-gray-600">رفع وإدارة صور المنتجات</p>
              </div>
            </div>
            
            {/* Image Statistics */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-green-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-green-600">{itemsWithImages}</div>
                <div className="text-sm text-green-700">منتج له صورة</div>
              </div>
              <div className="bg-orange-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-orange-600">{itemsWithoutImages}</div>
                <div className="text-sm text-orange-700">منتج بدون صورة</div>
              </div>
            </div>
            
            <button
              onClick={() => setShowImageUploadModal(true)}
              className="w-full bg-blue-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2"
            >
              <i className="ri-upload-line"></i>
              تحميل صور المنتجات تلقائياً
            </button>
          </div>

          {/* Data Management */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center">
                <i className="ri-database-line text-white text-xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">البيانات</h3>
                <p className="text-sm text-gray-600">إدارة بيانات التطبيق</p>
              </div>
            </div>
            
            <button
              onClick={() => setShowResetModal(true)}
              className="w-full bg-red-500 text-white py-3 rounded-xl font-bold"
            >
              إعادة تعيين البيانات
            </button>
          </div>
        </div>
      </div>

      {/* WhatsApp Modal */}
      {showWhatsAppModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="bg-green-500 text-white p-6 rounded-t-2xl">
              <h3 className="text-xl font-bold">تحديث رقم الواتساب</h3>
            </div>
            <div className="p-6">
              <input
                type="text"
                value={tempWhatsApp}
                onChange={(e) => setTempWhatsApp(e.target.value)}
                placeholder="رقم الواتساب (مثال: 966501234567)"
                className="w-full p-4 border border-gray-300 rounded-xl text-lg"
                dir="ltr"
              />
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowWhatsAppModal(false)}
                  className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-xl font-bold"
                >
                  إلغاء
                </button>
                <button
                  onClick={saveWhatsApp}
                  className="flex-1 bg-green-500 text-white py-3 rounded-xl font-bold"
                >
                  حفظ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Upload Modal */}
      {showImageUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="bg-blue-500 text-white p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold">تحميل صور المنتجات</h3>
                <button
                  onClick={() => setShowImageUploadModal(false)}
                  className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center"
                >
                  <i className="ri-close-line"></i>
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Instructions */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h4 className="font-bold text-blue-800 mb-2">📋 تعليمات مهمة:</h4>
                <div className="text-sm text-blue-700 space-y-1">
                  <p>• سمّ كل صورة برمز المنتج الخاص بها</p>
                  <p>• مثال: P001.jpg، B045.png، S003.jpg</p>
                  <p>• يمكن استخدام أي نوع صور (JPG, PNG, WebP)</p>
                  <p>• سيتم ربط الصور بالمنتجات تلقائياً</p>
                </div>
              </div>

              {/* Current Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-50 rounded-xl p-4 text-center">
                  <div className="text-xl font-bold text-green-600">{itemsWithImages}</div>
                  <div className="text-xs text-green-700">له صورة</div>
                </div>
                <div className="bg-orange-50 rounded-xl p-4 text-center">
                  <div className="text-xl font-bold text-orange-600">{itemsWithoutImages}</div>
                  <div className="text-xs text-orange-700">بدون صورة</div>
                </div>
              </div>

              {/* File Input */}
              <div className="space-y-4">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={isUploading}
                  className="w-full p-4 border-2 border-dashed border-blue-300 rounded-xl bg-blue-50 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-500 file:text-white file:font-bold"
                />
                
                {/* Upload Progress */}
                {isUploading && (
                  <div className="space-y-3">
                    <div className="bg-gray-200 rounded-full h-3">
                      <div 
                        className="bg-blue-500 h-3 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                    <p className="text-sm text-gray-600 text-center">{uploadStatus}</p>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>نجح: {uploadResults.success}</span>
                      <span>فشل: {uploadResults.failed}</span>
                      <span>المجموع: {uploadResults.total}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowImageUploadModal(false)}
                  disabled={isUploading}
                  className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-xl font-bold disabled:opacity-50"
                >
                  {isUploading ? 'جاري الرفع...' : 'إغلاق'}
                </button>
                <button
                  onClick={calculateImageStats}
                  disabled={isUploading}
                  className="bg-blue-500 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
                >
                  <i className="ri-refresh-line"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Data Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="bg-red-500 text-white p-6 rounded-t-2xl">
              <h3 className="text-xl font-bold">إعادة تعيين البيانات</h3>
            </div>
            <div className="p-6">
              <p className="text-gray-700 mb-6">
                هذا سيحذف جميع البيانات الحالية ويستعيد البيانات الافتراضية. هل أنت متأكد؟
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowResetModal(false)}
                  className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-xl font-bold"
                >
                  إلغاء
                </button>
                <button
                  onClick={resetData}
                  className="flex-1 bg-red-500 text-white py-3 rounded-xl font-bold"
                >
                  تأكيد الإعادة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3 grid grid-cols-5 gap-1">
        <Link href="/" className="flex flex-col items-center justify-center p-2">
          <i className="ri-home-line text-xl text-gray-400"></i>
          <span className="text-xs text-gray-400 mt-1">الرئيسية</span>
        </Link>
        <Link href="/items" className="flex flex-col items-center justify-center p-2">
          <i className="ri-product-hunt-line text-xl text-gray-400"></i>
          <span className="text-xs text-gray-400 mt-1">المنتجات</span>
        </Link>
        <Link href="/new-sale" className="flex flex-col items-center justify-center p-2">
          <i className="ri-add-circle-line text-xl text-gray-400"></i>
          <span className="text-xs text-gray-400 mt-1">بيع جديد</span>
        </Link>
        <Link href="/invoices" className="flex flex-col items-center justify-center p-2">
          <i className="ri-file-list-line text-xl text-gray-400"></i>
          <span className="text-xs text-gray-400 mt-1">الفواتير</span>
        </Link>
        <Link href="/settings" className="flex flex-col items-center justify-center p-2">
          <i className="ri-settings-3-line text-xl text-indigo-500"></i>
          <span className="text-xs text-indigo-500 mt-1">الإعدادات</span>
        </Link>
      </div>
    </div>
  );
}
