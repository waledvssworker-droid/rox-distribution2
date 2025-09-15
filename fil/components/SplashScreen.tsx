
'use client';

import { useState, useEffect } from 'react';
import { isNative } from '../lib/capacitor';

export default function SplashScreen() {
  const [isVisible, setIsVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // Show splash screen for 2.5 seconds
    const timer = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => {
        setIsVisible(false);
      }, 500);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

  return (
    <div 
      className={`fixed inset-0 z-[9999] bg-gradient-to-br from-orange-50 via-white to-amber-50 flex flex-col items-center justify-center transition-opacity duration-500 ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
      dir="rtl"
    >
      {/* Main Logo */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-32 h-32 mb-6 rounded-2xl overflow-hidden shadow-2xl bg-white p-4">
          <img
            src="https://static.readdy.ai/image/a1946d624d3a11355f1363040515ba22/b4631b5baa0b87a26f4cd18570041b67.png"
            alt="ROX Distribution Logo"
            className="w-full h-full object-contain"
          />
        </div>
        
        {/* App Title */}
        <h1 className="text-3xl font-bold text-gray-800 mb-2">ROX Distribution</h1>
        <p className="text-lg text-gray-600 mb-1">نظام إدارة المبيعات</p>
        <p className="text-sm text-gray-500">Sales Management System</p>
      </div>

      {/* Loading Animation */}
      <div className="flex flex-col items-center">
        <div className="w-12 h-12 relative mb-4">
          <div className="absolute inset-0 border-4 border-orange-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-orange-500 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p className="text-sm text-gray-500 animate-pulse">جاري التحميل...</p>
      </div>

      {/* Version Info */}
      <div className="absolute bottom-8 text-center">
        <p className="text-xs text-gray-400">الإصدار 1.0.0</p>
        {isNative() && (
          <p className="text-xs text-blue-500 mt-1">🚀 التطبيق الأصلي</p>
        )}
      </div>

      {/* Decorative Elements */}
      <div className="absolute top-10 left-10 w-16 h-16 bg-orange-100 rounded-full opacity-50 animate-pulse"></div>
      <div className="absolute bottom-20 right-8 w-12 h-12 bg-amber-100 rounded-full opacity-40 animate-pulse delay-1000"></div>
      <div className="absolute top-1/3 right-12 w-8 h-8 bg-yellow-100 rounded-full opacity-30 animate-pulse delay-500"></div>
    </div>
  );
}
