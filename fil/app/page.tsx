
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LocalDatabase, Category, Item } from '../lib/database';
import PWAInstaller from '../components/PWAInstaller';
import { triggerHaptic, isNative, getAppInfo } from '../lib/capacitor';

export default function Home() {
  const [totalBuyers, setTotalBuyers] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [showResetModal, setShowResetModal] = useState(false);
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalItems: 0,
    totalBuyers: 0,
    totalProducts: 0
  });

  const db = LocalDatabase.getInstance();
  const router = useRouter();

  const loadData = () => {
    // Get buyers count
    const buyers = db.getBuyers();
    const activeBuyers = buyers.filter(buyer => buyer.is_active);
    setTotalBuyers(activeBuyers.length);

    // Get items count
    const items = db.getItems();
    const activeItems = items.filter(item => item.is_active);
    setTotalItems(activeItems.length);

    // Get recent orders
    const orders = db.getOrders();
    const recentOrdersData = orders
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 3);
    setRecentOrders(recentOrdersData);

    // Calculate total items sold
    const orderItems = db.getOrderItems();
    const totalSoldItems = orderItems.reduce((sum, item) => sum + item.qty, 0);

    // Update stats
    setStats({
      totalOrders: orders.length,
      totalItems: totalSoldItems,
      totalBuyers: activeBuyers.length,
      totalProducts: activeItems.length
    });
  };

  useEffect(() => {
    // Seed initial data if not done
    const settings = db.getSettings();
    if (!settings.seed_done) {
      db.seedInitialData();
    }

    loadData();
  }, []);

  // Reset and reload all data
  const handleDataReset = async () => {
    await triggerHaptic('heavy');
    db.forceReseedData();
    loadData();
    setShowResetModal(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleQuickAction = async (action: string) => {
    await triggerHaptic('light');
    
    switch (action) {
      case 'new-sale':
        router.push('/new-sale');
        break;
      case 'invoices':
        router.push('/invoices');
        break;
      case 'buyers':
        router.push('/buyers');
        break;
      case 'items':
        router.push('/items');
        break;
      default:
        break;
    }
  };

  const appInfo = getAppInfo();

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-purple-50" dir="rtl">
      {/* Header with Settings Button */}
      <div className="bg-white shadow-sm">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-['Pacifico'] text-indigo-600 mb-1">ROX</h1>
              <p className="text-gray-600">نظام إدارة المبيعات</p>
              {appInfo.isNative && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-600 font-bold">إصدار محسن</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-500" suppressHydrationWarning={true}>
                  {new Date().toLocaleDateString('en-GB', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
                {appInfo.isNative && (
                  <p className="text-xs text-purple-600 mt-1">
                    📱 {appInfo.platform === 'android' ? 'أندرويد' : 'آيفون'}
                  </p>
                )}
              </div>
              {/* Settings Button */}
              <Link
                href="/settings"
                className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 hover:bg-indigo-200 transition-colors shadow-md"
              >
                <i className="ri-settings-3-line text-xl"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Quick Actions with Capacitor haptic feedback */}
      <div className="p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-6">الإجراءات السريعة</h2>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => handleQuickAction('new-sale')}
            className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <i className="ri-add-circle-line text-2xl"></i>
            </div>
            <h3 className="font-bold text-lg mb-1">بيع جديد</h3>
            <p className="text-sm opacity-90">إنشاء فاتورة مبيعات</p>
          </button>

          <button
            onClick={() => handleQuickAction('invoices')}
            className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <i className="ri-file-list-line text-2xl"></i>
            </div>
            <h3 className="font-bold text-lg mb-1">الفواتير</h3>
            <p className="text-sm opacity-90">عرض جميع الفواتير</p>
          </button>

          <button
            onClick={() => handleQuickAction('buyers')}
            className="bg-gradient-to-br from-orange-500 to-red-500 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <i className="ri-user-line text-2xl"></i>
            </div>
            <h3 className="font-bold text-lg mb-1">المشترين</h3>
            <p className="text-sm opacity-90">إدارة قائمة المشترين</p>
          </button>

          <button
            onClick={() => handleQuickAction('items')}
            className="bg-gradient-to-br from-purple-500 to-pink-500 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <i className="ri-shopping-bag-line text-2xl"></i>
            </div>
            <h3 className="font-bold text-lg mb-1">المنتجات</h3>
            <p className="text-sm opacity-90">إدارة قائمة المنتجات</p>
          </button>
        </div>

        {/* Enhanced Statistics with Capacitor features */}
        <div className="bg-white rounded-2xl p-6 shadow-lg mb-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <i className="ri-bar-chart-2-line text-indigo-600"></i>
            الإحصائيات
          </h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl">
              <div className="text-2xl font-bold text-blue-600 mb-1">{stats.totalOrders}</div>
              <div className="text-sm text-blue-800">إجمالي الفواتير</div>
            </div>
            
            <div className="text-center p-4 bg-gradient-to-br from-green-50 to-emerald-100 rounded-xl">
              <div className="text-2xl font-bold text-green-600 mb-1">{stats.totalItems}</div>
              <div className="text-sm text-green-800">إجمالي المبيعات</div>
            </div>
            
            <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-red-100 rounded-xl">
              <div className="text-2xl font-bold text-orange-600 mb-1">{stats.totalBuyers}</div>
              <div className="text-sm text-orange-800">عدد المشترين</div>
            </div>
            
            <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-pink-100 rounded-xl">
              <div className="text-2xl font-bold text-purple-600 mb-1">{stats.totalProducts}</div>
              <div className="text-sm text-purple-800">عدد المنتجات</div>
            </div>
          </div>
        </div>

        {/* Capacitor Features Showcase */}
        {appInfo.isNative && (
          <div className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-2xl p-6 shadow-lg mb-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-rocket-line text-3xl"></i>
              </div>
              <h3 className="text-xl font-bold mb-2">مرحباً بك في الإصدار المحسن!</h3>
              <p className="text-sm opacity-90 mb-4">
                تستخدم الآن إصدار التطبيق الأصلي مع ميزات محسنة
              </p>
              
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <i className="ri-check-line text-green-300"></i>
                  <span>حفظ محسن للفواتير</span>
                </div>
                <div className="flex items-center gap-2">
                  <i className="ri-check-line text-green-300"></i>
                  <span>ردود فعل اهتزازية</span>
                </div>
                <div className="flex items-center gap-2">
                  <i className="ri-check-line text-green-300"></i>
                  <span>مشاركة أفضل</span>
                </div>
                <div className="flex items-center gap-2">
                  <i className="ri-check-line text-green-300"></i>
                  <span>أداء أسرع</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Activity with haptic feedback */}
        {recentOrders.length > 0 && (
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <i className="ri-time-line text-indigo-600"></i>
              آخر الفواتير
            </h3>
            
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => handleQuickAction('invoices')}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors"
                >
                  <div>
                    <p className="font-bold text-gray-800">{order.buyer_name}</p>
                    <p className="text-sm text-gray-600" suppressHydrationWarning={true}>
                      {new Date(order.created_at).toLocaleDateString('en-GB')} - {order.total} منتج
                    </p>
                  </div>
                  <i className="ri-arrow-left-s-line text-gray-400"></i>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Data Reset Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-refresh-line text-2xl text-red-600"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-2">إعادة تحديث البيانات</h3>
              <p className="text-gray-600 text-sm">
                سيتم إعادة تحميل جميع المنتجات الـ141 وإعادة ضبط النظام
              </p>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-4">
                <p className="text-xs text-yellow-800">
                  ⚠️ ستبقى الفواتير والمشترين محفوظة
                </p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={handleDataReset}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold"
              >
                إعادة التحديث
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PWA Installer */}
      <PWAInstaller />
    </div>
  );
}
