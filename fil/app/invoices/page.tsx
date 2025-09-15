
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LocalDatabase, Order, OrderItem, Item } from '../../lib/database';
import { triggerHaptic, isNative } from '../../lib/capacitor';
import { useRouter } from 'next/navigation';

export default function Invoices() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editBuyerName, setEditBuyerName] = useState('');
  const db = LocalDatabase.getInstance();
  const router = useRouter();

  useEffect(() => {
    setOrders(db.getOrders());
    setOrderItems(db.getOrderItems());
    setItems(db.getItems());
  }, []);

  const filteredOrders = orders.filter(order =>
    order.buyer_name.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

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

  const getOrderItemsCount = (orderId: number) => {
    return orderItems.filter(item => item.order_ref === orderId).length;
  };

  const toggleMultiSelectMode = () => {
    setIsMultiSelectMode(!isMultiSelectMode);
    setSelectedOrders([]);
  };

  const toggleOrderSelection = (orderId: number) => {
    if (selectedOrders.includes(orderId)) {
      setSelectedOrders(selectedOrders.filter(id => id !== orderId));
    } else {
      setSelectedOrders([...selectedOrders, orderId]);
    }
  };

  const selectAllOrders = () => {
    if (selectedOrders.length === filteredOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(filteredOrders.map(order => order.id));
    }
  };

  const deleteSelectedOrders = () => {
    if (selectedOrders.length === 0) return;
    
    const orderCount = selectedOrders.length;
    if (confirm(`هل أنت متأكد من حذف ${orderCount} فاتورة${orderCount > 1 ? ' مختارة' : ''}؟`)) {
      // Delete orders
      const updatedOrders = orders.filter(order => !selectedOrders.includes(order.id));
      setOrders(updatedOrders);
      db.saveOrders(updatedOrders);

      // Delete related order items
      const updatedOrderItems = orderItems.filter(item => !selectedOrders.includes(item.order_ref));
      setOrderItems(updatedOrderItems);
      db.saveOrderItems(updatedOrderItems);

      setSelectedOrders([]);
      setIsMultiSelectMode(false);
    }
  };

  const deleteOrder = async (orderId: number) => {
    const confirmed = window.confirm('هل تريد حذف هذه الفاتورة نهائياً؟');
    if (!confirmed) return;

    await triggerHaptic('medium');
    const updatedOrders = orders.filter(order => order.id !== orderId);
    const updatedOrderItems = orderItems.filter(item => item.order_ref !== orderId);
    
    db.saveOrders(updatedOrders);
    db.saveOrderItems(updatedOrderItems);
    
    setOrders(updatedOrders);
    window.location.reload();
  };

  const handleOrderClick = async (orderId: number) => {
    await triggerHaptic('light');
    router.push(`/invoice/${orderId}`);
  };

  const handleNewSaleClick = async () => {
    await triggerHaptic('light');
    router.push('/new-sale');
  };

  const openEditModal = (order: Order) => {
    setEditingOrder(order);
    setEditBuyerName(order.buyer_name);
    setShowEditModal(true);
  };

  const handleEditOrder = () => {
    if (!editingOrder || !editBuyerName.trim()) return;

    const updatedOrders = orders.map(order =>
      order.id === editingOrder.id
        ? { ...order, buyer_name: editBuyerName.trim() }
        : order
    );

    setOrders(updatedOrders);
    db.saveOrders(updatedOrders);
    setShowEditModal(false);
    setEditingOrder(null);
    setEditBuyerName('');
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm p-4">
        <div className="flex items-center justify-between">
          <Link href="/">
            <i className="ri-arrow-right-line text-2xl text-gray-600"></i>
          </Link>
          <h1 className="text-lg font-bold text-gray-800">الفواتير السابقة</h1>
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
                onClick={selectAllOrders}
                className="flex items-center gap-2 px-3 py-2 bg-purple-100 text-purple-700 rounded-lg font-bold text-sm"
              >
                <i className="ri-checkbox-line"></i>
                {selectedOrders.length === filteredOrders.length ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
              </button>
              <span className="text-purple-700 font-bold">
                {selectedOrders.length} من {filteredOrders.length} محدد
              </span>
            </div>
            
            {selectedOrders.length > 0 && (
              <button
                onClick={deleteSelectedOrders}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-bold text-sm hover:bg-red-600 transition-colors"
              >
                <i className="ri-delete-bin-line"></i>
                حذف المحدد ({selectedOrders.length})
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
            placeholder="البحث في الفواتير..."
            className="w-full p-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <i className="ri-search-line absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
        </div>
      </div>

      {/* Orders List with Capacitor haptic feedback */}
      <div className="px-4 pb-6">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-file-list-line text-4xl text-gray-400"></i>
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">لا توجد فواتير</h3>
            <p className="text-gray-600">لم يتم إنشاء أي فواتير بعد</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const relatedItems = orderItems.filter(item => item.order_ref === order.id);
              
              return (
                <div key={order.id} className="bg-white rounded-2xl shadow-lg overflow-hidden">
                  <div 
                    onClick={() => handleOrderClick(order.id)}
                    className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      {/* Selection checkbox in multi-select mode */}
                      {isMultiSelectMode && (
                        <div 
                          onClick={() => toggleOrderSelection(order.id)}
                          className="w-6 h-6 flex items-center justify-center cursor-pointer"
                        >
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                            selectedOrders.includes(order.id)
                              ? 'bg-purple-500 border-purple-500'
                              : 'border-gray-300'
                          }`}>
                            {selectedOrders.includes(order.id) && (
                              <i className="ri-check-line text-white text-sm"></i>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                          <i className="ri-file-text-line text-xl text-purple-600"></i>
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-800">{order.buyer_name}</h3>
                          <p className="text-sm text-gray-600" suppressHydrationWarning={true}>
                            {formatDate(order.created_at)}
                          </p>
                          <div className="flex items-center gap-4 mt-1">
                            <p className="text-xs text-purple-600 font-bold">
                              {getOrderItemsCount(order.id)} منتج
                            </p>
                            <p className="text-xs text-green-600 font-bold">
                              إجمالي: {order.total}
                            </p>
                            <p className="text-xs text-gray-500">
                              #{order.id}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons - hide in multi-select mode */}
                      {!isMultiSelectMode && (
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/invoice/${order.id}`}
                            className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 hover:bg-green-200 transition-colors"
                          >
                            <i className="ri-eye-line"></i>
                          </Link>
                          <button
                            onClick={() => openEditModal(order)}
                            className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 hover:bg-blue-200 transition-colors"
                          >
                            <i className="ri-edit-line"></i>
                          </button>
                          <button
                            onClick={() => deleteOrder(order.id)}
                            className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-600 hover:bg-red-200 transition-colors"
                          >
                            <i className="ri-delete-bin-line"></i>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="border-t border-gray-100 px-4 py-3 bg-gray-50 flex justify-between items-center">
                    <button
                      onClick={() => handleOrderClick(order.id)}
                      className="bg-blue-500 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-blue-600 transition-colors flex items-center gap-2"
                    >
                      <i className="ri-eye-line"></i>
                      عرض الفاتورة
                    </button>
                    
                    <button
                      onClick={() => deleteOrder(order.id)}
                      className="bg-red-500 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-red-600 transition-colors flex items-center gap-2"
                    >
                      <i className="ri-delete-bin-line"></i>
                      حذف
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Order Modal */}
      {showEditModal && editingOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-center mb-4">تعديل الفاتورة</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">اسم المشتري</label>
                <input
                  type="text"
                  value={editBuyerName}
                  onChange={(e) => setEditBuyerName(e.target.value)}
                  placeholder="اسم المشتري"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                  autoFocus
                />
              </div>
              
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600" suppressHydrationWarning={true}>
                  <strong>التاريخ:</strong> {formatDate(editingOrder.created_at)}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>عدد المنتجات:</strong> {getOrderItemsCount(editingOrder.id)}
                </p>
                <p className="text-sm text-gray-600">
                  <strong>الإجمالي:</strong> {editingOrder.total}
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingOrder(null);
                  setEditBuyerName('');
                }}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-xl font-bold"
              >
                إلغاء
              </button>
              <button
                onClick={handleEditOrder}
                disabled={!editBuyerName.trim()}
                className="flex-1 py-3 bg-purple-500 text-white rounded-xl font-bold disabled:bg-gray-300"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
