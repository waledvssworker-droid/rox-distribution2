'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { LocalDatabase, Item } from '../../lib/database';

function CartContent() {
  const searchParams = useSearchParams();
  const buyerName = searchParams.get('buyer') || '';
  const [cart, setCart] = useState<Array<{item: Item, quantity: number}>>([]);
  const db = LocalDatabase.getInstance();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedCart = localStorage.getItem('rox_current_cart');
      if (savedCart) {
        const cartData = JSON.parse(savedCart);
        setCart(cartData.items || []);
      }
    }
  }, []);

  const updateQuantity = (itemId: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    
    const updatedCart = cart.map(c => 
      c.item.id === itemId ? { ...c, quantity: newQuantity } : c
    );
    setCart(updatedCart);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('rox_current_cart', JSON.stringify({ buyerName, items: updatedCart }));
    }
  };

  const removeFromCart = (itemId: number) => {
    const updatedCart = cart.filter(c => c.item.id !== itemId);
    setCart(updatedCart);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('rox_current_cart', JSON.stringify({ buyerName, items: updatedCart }));
    }
  };

  const getTotalItems = () => {
    return cart.reduce((sum, c) => sum + c.quantity, 0);
  };

  const completeSale = () => {
    if (cart.length === 0) return;

    const orders = db.getOrders();
    const orderItems = db.getOrderItems();
    
    const newOrderId = orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1;
    const newOrder = {
      id: newOrderId,
      buyer_name: buyerName,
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

    // Clear cart
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rox_current_cart');
    }

    // Redirect to invoice
    window.location.href = `/invoice/${newOrderId}`;
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center p-6">
          <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-shopping-cart-line text-4xl text-gray-400"></i>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">السلة فارغة</h2>
          <p className="text-gray-600 mb-6">لم تقم بإضافة أي منتجات بعد</p>
          <Link
            href={`/new-sale?buyer=${encodeURIComponent(buyerName)}`}
            className="bg-blue-500 text-white px-6 py-3 rounded-xl font-bold inline-block"
          >
            إضافة منتجات
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm p-4">
        <div className="flex items-center justify-between">
          <Link href={`/new-sale?buyer=${encodeURIComponent(buyerName)}`}>
            <i className="ri-arrow-right-line text-2xl text-gray-600"></i>
          </Link>
          <div className="text-center">
            <h1 className="text-lg font-bold text-gray-800">السلة</h1>
            <p className="text-sm text-gray-600">{buyerName}</p>
          </div>
          <div></div>
        </div>
      </div>

      {/* Cart Items */}
      <div className="p-4 pb-24">
        <div className="space-y-3">
          {cart.map((cartItem) => (
            <div key={cartItem.item.id} className="bg-white rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-lg flex items-center justify-center overflow-hidden">
                  {cartItem.item.image_url ? (
                    <img
                      src={cartItem.item.image_url}
                      alt={cartItem.item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={`https://readdy.ai/api/search-image?query=icon%2C%203D%20cartoon%2C%20$%7BcartItem.item.name%7D%2C%20the%20icon%20should%20take%20up%2070%25%20of%20the%20frame%2C%20vibrant%20colors%20with%20soft%20gradients%2C%20minimalist%20design%2C%20smooth%20rounded%20shapes%2C%20subtle%20shading%2C%20no%20outlines%2C%20centered%20composition%2C%20isolated%20on%20white%20background%2C%20playful%20and%20friendly%20aesthetic%2C%20isometric%20perspective%2C%20high%20detail%20quality%2C%20clean%20and%20modern%20look%2C%20single%20object%20focus&width=200&height=200&seq=${cartItem.item.id}&orientation=squarish`}
                      alt={cartItem.item.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className="font-bold text-gray-800">{cartItem.item.name}</h3>
                  <p className="text-sm text-gray-600">{cartItem.item.weight}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(cartItem.item.id, cartItem.quantity - 1)}
                    className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center"
                  >
                    <i className="ri-subtract-line"></i>
                  </button>
                  <span className="font-bold text-lg w-8 text-center">{cartItem.quantity}</span>
                  <button
                    onClick={() => updateQuantity(cartItem.item.id, cartItem.quantity + 1)}
                    className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center"
                  >
                    <i className="ri-add-line"></i>
                  </button>
                </div>

                <button
                  onClick={() => removeFromCart(cartItem.item.id)}
                  className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-600"
                >
                  <i className="ri-delete-bin-line"></i>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fixed Bottom */}
      <div className="fixed bottom-0 w-full bg-white border-t border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <span className="text-lg font-bold text-gray-800">إجمالي المنتجات:</span>
          <span className="text-2xl font-bold text-blue-600">{getTotalItems()}</span>
        </div>
        <button
          onClick={completeSale}
          className="w-full bg-green-500 text-white py-4 rounded-xl text-lg font-bold hover:bg-green-600 transition-colors"
        >
          إتمام عملية البيع
        </button>
      </div>
    </div>
  );
}

export default function Cart() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="text-center">جاري التحميل...</div></div>}>
      <CartContent />
    </Suspense>
  );
}