
'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-6" dir="rtl">
        <div className="bg-white rounded-2xl p-8 shadow-lg text-center max-w-md">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <i className="ri-wifi-line text-4xl text-green-600"></i>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-4">متصل بالإنترنت</h1>
          <p className="text-gray-600 mb-6">تم استعادة الاتصال بالإنترنت بنجاح!</p>
          <Link 
            href="/"
            className="inline-block bg-green-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-600 transition-colors"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-100 flex items-center justify-center p-6" dir="rtl">
      <div className="bg-white rounded-2xl p-8 shadow-lg text-center max-w-md">
        {/* ROX Logo */}
        <div className="w-24 h-24 mx-auto mb-6 rounded-xl overflow-hidden shadow-lg bg-white p-3">
          <img
            src="https://static.readdy.ai/image/a1946d624d3a11355f1363040515ba22/b4631b5baa0b87a26f4cd18570041b67.png"
            alt="ROX Distribution"
            className="w-full h-full object-contain"
          />
        </div>

        <h1 className="text-2xl font-bold text-gray-800 mb-4">ROX Distribution</h1>
        <h2 className="text-xl font-bold text-orange-600 mb-4">وضع عدم الاتصال</h2>
        
        <div className="bg-orange-50 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-center mb-3">
            <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse mr-2"></div>
            <span className="text-orange-800 font-bold">التطبيق يعمل بدون إنترنت</span>
          </div>
          <p className="text-sm text-orange-700">جميع الوظائف متاحة - البيانات محفوظة محلياً</p>
        </div>

        {/* Available Features */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <span className="text-green-800 font-bold">إدارة المنتجات</span>
            <i className="ri-check-line text-green-600"></i>
          </div>
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <span className="text-green-800 font-bold">إنشاء الفواتير</span>
            <i className="ri-check-line text-green-600"></i>
          </div>
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <span className="text-green-800 font-bold">إدارة المشترين</span>
            <i className="ri-check-line text-green-600"></i>
          </div>
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <span className="text-green-800 font-bold">الإعدادات</span>
            <i className="ri-check-line text-green-600"></i>
          </div>
        </div>

        <div className="text-center space-y-3">
          <Link 
            href="/"
            className="block bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-600 transition-colors"
          >
            <i className="ri-home-line mr-2"></i>
            الانتقال للرئيسية
          </Link>
          
          <button
            onClick={() => window.location.reload()}
            className="block w-full bg-gray-200 text-gray-800 px-6 py-3 rounded-xl font-bold hover:bg-gray-300 transition-colors"
          >
            <i className="ri-refresh-line mr-2"></i>
            إعادة المحاولة
          </button>
        </div>

        <div className="mt-6 text-xs text-gray-500">
          <p>🔒 البيانات محفوظة بأمان على جهازك</p>
          <p>📱 التطبيق يعمل بكامل وظائفه بدون إنترنت</p>
        </div>
      </div>
    </div>
  );
}
