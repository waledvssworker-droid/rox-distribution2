
'use client';

import { useState, useEffect } from 'react';
import { isNative, getPlatform } from '../lib/capacitor';

export default function PWAInstaller() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showAlwaysVisible, setShowAlwaysVisible] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    // If app is running natively, don't show PWA installer
    if (isNative()) {
      setIsInstalled(true);
      setShowAlwaysVisible(false);
      return;
    }

    // Monitor online/offline status
    const handleOnline = () => {
      setIsOnline(true);
      console.log('🌐 Back online!');
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      console.log('📱 Offline mode - ROX continues to work');
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallButton(true);
      setShowAlwaysVisible(false);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowInstallButton(false);
      setShowAlwaysVisible(false);
      setDeferredPrompt(null);
    };

    // Check if app is already installed
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      setShowAlwaysVisible(false);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Enhanced Service Worker registration with ROX branding
    if ('serviceWorker' in navigator) {
      const registerServiceWorker = async () => {
        try {
          // Create enhanced service worker with ROX branding
          const swCode = `
const CACHE_NAME = 'ROX-Distribution-v2.1';
const urlsToCache = [
  '/',
  '/buyers',
  '/items', 
  '/new-sale',
  '/cart',
  '/invoices',
  '/settings',
  '/offline',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// Install - cache everything needed for offline ROX experience
self.addEventListener('install', (event) => {
  console.log('🚀 ROX Distribution Service Worker installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('📦 ROX caching resources for offline use');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        self.skipWaiting();
        return self.clients.matchAll();
      })
      .then((clients) => {
        console.log('✅ ROX Distribution fully ready for offline use!');
        clients.forEach(client => {
          client.postMessage({
            type: 'ROX_OFFLINE_READY',
            message: 'ROX Distribution ready for complete offline operation!'
          });
        });
      })
      .catch((error) => {
        console.error('❌ ROX Service Worker install failed:', error);
      })
  );
});

// Activate - clean up and take control
self.addEventListener('activate', (event) => {
  console.log('🔄 ROX Distribution Service Worker activating...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME && cacheName.startsWith('ROX-')) {
              console.log('🗑️ Removing old ROX cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('✅ ROX Distribution Service Worker activated');
        return self.clients.claim();
      })
  );
});

// Fetch - cache first strategy for complete offline ROX functionality
self.addEventListener('fetch', (event) => {
  const request = event.request;
  
  // Skip non-GET requests
  if (request.method !== 'GET') return;
  
  // Skip external requests (like Google Fonts, images from other domains)
  if (!request.url.startsWith(self.location.origin)) {
    return;
  }
  
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          // Return cached version immediately
          return cachedResponse;
        }
        
        // Try to fetch from network
        return fetch(request)
          .then((response) => {
            // Check if response is valid
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // Clone the response for caching
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(request, responseToCache);
              });
            
            return response;
          })
          .catch(() => {
            // Network failed - serve offline page for navigation requests
            if (request.mode === 'navigate') {
              return caches.match('/offline') || caches.match('/');
            }
            // For other requests, return empty response
            return new Response('', { 
              status: 200,
              headers: { 'Content-Type': 'text/plain' }
            });
          });
      })
  );
});

// Handle background sync for ROX data
self.addEventListener('sync', (event) => {
  if (event.tag === 'rox-data-sync') {
    console.log('🔄 ROX background data sync requested');
    // Handle background sync when connection is restored
  }
});

// Handle push notifications for ROX
self.addEventListener('push', (event) => {
  if (event.data) {
    const options = {
      body: event.data.text(),
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-72x72.png',
      tag: 'rox-notification',
      vibrate: [200, 100, 200],
      requireInteraction: true
    };
    
    event.waitUntil(
      self.registration.showNotification('ROX Distribution', options)
    );
  }
});
          `;

          // Register service worker with inline code
          const blob = new Blob([swCode], { type: 'application/javascript' });
          const swUrl = URL.createObjectURL(blob);
          
          const registration = await navigator.serviceWorker.register(swUrl, {
            scope: '/'
          });
          
          console.log('✅ ROX Distribution Service Worker registered successfully');
          
          // Listen for messages from service worker
          navigator.serviceWorker.addEventListener('message', event => {
            if (event.data && event.data.type === 'ROX_OFFLINE_READY') {
              console.log('🚀 ROX Distribution fully operational offline');
              setOfflineReady(true);
              
              // Show ROX branded offline ready notification
              setTimeout(() => {
                const notification = document.createElement('div');
                notification.innerHTML = `
                  <div style="position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #f97316, #ea580c); color: white; padding: 20px 30px; border-radius: 15px; box-shadow: 0 8px 25px rgba(0,0,0,0.15); z-index: 10000; font-family: Arial, sans-serif; text-align: center; max-width: 90vw; min-width: 320px;">
                    <div style="font-weight: bold; margin-bottom: 8px; font-size: 16px;">🚀 ROX Distribution جاهز للعمل الكامل!</div>
                    <div style="font-size: 13px; opacity: 0.95; margin-bottom: 8px;">يعمل بدون إنترنت - جميع الوظائف متاحة</div>
                    <div style="font-size: 11px; opacity: 0.9;">📦 المنتجات • 👥 المشترين • 🧾 الفواتير • ⚙️ الإعدادات</div>
                  </div>
                `;
                document.body.appendChild(notification);
                
                setTimeout(() => {
                  notification.remove();
                }, 8000);
              }, 2000);
            }
          });

          // Handle service worker updates
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  console.log('🔄 ROX Distribution updated with enhanced offline support');
                }
              });
            }
          });

        } catch (error) {
          console.log('ℹ️ ROX offline mode setup failed:', error);
        }
      };

      registerServiceWorker();
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setShowInstallButton(false);
      setShowAlwaysVisible(false);
    }
  };

  const showInstallInstructions = () => {
    setShowInstructions(true);
  };

  const closeInstructions = () => {
    setShowInstructions(false);
  };

  const hideAlwaysVisible = () => {
    setShowAlwaysVisible(false);
  };

  // Don't render anything if running natively
  if (isNative() || isInstalled) {
    return null;
  }

  return (
    <>
      {/* Online/Offline Status Indicator with ROX branding */}
      {!isNative() && (
        <div className={`fixed top-4 right-4 z-50 transition-all duration-300 ${
          isOnline ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}>
          <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl px-4 py-2 shadow-lg">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              <span className="text-sm font-bold">ROX - وضع بدون إنترنت</span>
            </div>
            <div className="text-xs opacity-90 mt-1">جميع الوظائف متاحة</div>
          </div>
        </div>
      )}

      {/* ROX Offline Ready Indicator */}
      {offlineReady && !isOnline && (
        <div className="fixed top-4 left-4 z-50">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl px-4 py-2 shadow-lg">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-300 rounded-full animate-pulse"></div>
              <span className="text-sm font-bold">ROX متاح بالكامل</span>
            </div>
          </div>
        </div>
      )}

      {/* Auto Install Prompt with ROX branding */}
      {showInstallButton && (
        <div className="fixed bottom-4 left-4 right-4 z-50">
          <div className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-2xl p-4 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center overflow-hidden">
                <img
                  src="https://static.readdy.ai/image/a1946d624d3a11355f1363040515ba22/b4631b5baa0b87a26f4cd18570041b67.png"
                  alt="ROX"
                  className="w-8 h-8 object-contain"
                />
              </div>
              <div className="flex-1">
                <h3 className="font-bold">تثبيت ROX Distribution</h3>
                <p className="text-sm opacity-90">للعمل بدون إنترنت والوصول السريع</p>
              </div>
              <button
                onClick={handleInstallClick}
                className="bg-white text-orange-600 px-4 py-2 rounded-xl font-bold text-sm"
              >
                تثبيت
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Always Visible Install Card with ROX branding */}
      {showAlwaysVisible && (
        <div className="fixed bottom-4 left-4 right-4 z-40">
          <div className="bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl p-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center overflow-hidden">
                  <img
                    src="https://static.readdy.ai/image/a1946d624d3a11355f1363040515ba22/b4631b5baa0b87a26f4cd18570041b67.png"
                    alt="ROX"
                    className="w-6 h-6 object-contain"
                  />
                </div>
                <div>
                  <p className="font-bold text-sm">تثبيت ROX للعمل بدون إنترنت</p>
                  <p className="text-xs opacity-90">نظام إدارة المبيعات المتكامل!</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={showInstallInstructions}
                  className="bg-white/20 text-white px-3 py-2 rounded-lg text-xs font-bold"
                >
                  كيف؟
                </button>
                <button
                  onClick={hideAlwaysVisible}
                  className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center"
                >
                  <i className="ri-close-line text-sm"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Instructions Modal with ROX branding */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto">
            {/* Header with ROX branding */}
            <div className="bg-gradient-to-r from-orange-500 to-amber-600 text-white p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center overflow-hidden">
                    <img
                      src="https://static.readdy.ai/image/a1946d624d3a11355f1363040515ba22/b4631b5baa0b87a26f4cd18570041b67.png"
                      alt="ROX Distribution"
                      className="w-8 h-8 object-contain"
                    />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">تثبيت ROX Distribution</h3>
                    <p className="text-sm opacity-90">على هاتفك الذكي</p>
                  </div>
                </div>
                <button
                  onClick={closeInstructions}
                  className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                >
                  <i className="ri-close-line text-xl"></i>
                </button>
              </div>
              
              {/* Quick Install Button */}
              {deferredPrompt && (
                <div className="mt-4 p-4 bg-white/10 rounded-xl border border-white/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm">تثبيت ROX فوري</p>
                      <p className="text-xs opacity-80">تثبيت بضغطة واحدة</p>
                    </div>
                    <button
                      onClick={handleInstallClick}
                      className="bg-white text-orange-600 px-4 py-2 rounded-xl font-bold text-sm hover:bg-gray-100 transition-colors flex items-center gap-2"
                    >
                      <i className="ri-download-line"></i>
                      تثبيت الآن
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Android Instructions */}
              <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                    <i className="ri-android-line text-white text-xl"></i>
                  </div>
                  <h4 className="text-lg font-bold text-green-800">للأندرويد</h4>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">1</div>
                    <div>
                      <p className="font-bold text-green-800">افتح Chrome</p>
                      <p className="text-sm text-green-700">تأكد من استخدام متصفح Chrome</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">2</div>
                    <div>
                      <p className="font-bold text-green-800">اضغط على زر القائمة (⋮)</p>
                      <p className="text-sm text-green-700">في أعلى يمين المتصفح</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">3</div>
                    <div>
                      <p className="font-bold text-green-800">اختر "إضافة إلى الشاشة الرئيسية"</p>
                      <p className="text-sm text-green-700">أو "Add to Home screen"</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">4</div>
                    <div>
                      <p className="font-bold text-green-800">اضغط "إضافة"</p>
                      <p className="text-sm text-green-700">سيظهر تطبيق ROX في الشاشة الرئيسية</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* iPhone Instructions */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                    <i className="ri-apple-line text-white text-xl"></i>
                  </div>
                  <h4 className="text-lg font-bold text-blue-800">للآيفون</h4>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">1</div>
                    <div>
                      <p className="font-bold text-blue-800">افتح Safari</p>
                      <p className="text-sm text-blue-700">تأكد من استخدام متصفح Safari</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">2</div>
                    <div>
                      <p className="font-bold text-blue-800">اضغط زر المشاركة</p>
                      <p className="text-sm text-blue-700">الرمز المربع بسهم لأعلى في الأسفل</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">3</div>
                    <div>
                      <p className="font-bold text-blue-800">اختر "إضافة إلى الشاشة الرئيسية"</p>
                      <p className="text-sm text-blue-700">أو "Add to Home Screen"</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">4</div>
                    <div>
                      <p className="font-bold text-blue-800">اضغط "إضافة"</p>
                      <p className="text-sm text-blue-700">سيظهر تطبيق ROX في الشاشة الرئيسية</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ROX Benefits */}
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                <h4 className="text-lg font-bold text-orange-800 mb-3 flex items-center gap-2">
                  <i className="ri-star-line"></i>
                  مزايا تطبيق ROX Distribution
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <i className="ri-check-line text-orange-600"></i>
                    <span className="text-sm text-orange-700">أيقونة ROX على الشاشة الرئيسية</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <i className="ri-check-line text-orange-600"></i>
                    <span className="text-sm text-orange-700">يعمل بدون إنترنت بالكامل</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <i className="ri-check-line text-orange-600"></i>
                    <span className="text-sm text-orange-700">فتح سريع مثل التطبيقات العادية</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <i className="ri-check-line text-orange-600"></i>
                    <span className="text-sm text-orange-700">إدارة مبيعات شاملة ومتقدمة</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <i className="ri-check-line text-orange-600"></i>
                    <span className="text-sm text-orange-700">لا يحتاج مساحة تخزين كبيرة</span>
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <button
                onClick={closeInstructions}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white py-4 rounded-xl text-lg font-bold hover:from-orange-600 hover:to-amber-700 transition-colors"
              >
                فهمت، شكراً
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
