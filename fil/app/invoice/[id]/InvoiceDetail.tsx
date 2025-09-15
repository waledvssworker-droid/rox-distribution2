
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LocalDatabase, Order, OrderItem, Item } from '../../../lib/database';

interface InvoiceDetailProps {
  invoiceId: string;
}

export default function InvoiceDetail({ invoiceId }: InvoiceDetailProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<Array<OrderItem & { item: Item | null }>>([]);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  
  const db = LocalDatabase.getInstance();
  const router = useRouter();

  useEffect(() => {
    const orderId = parseInt(invoiceId);
    const orders = db.getOrders();
    const allOrderItems = db.getOrderItems();
    const items = db.getItems();
    const settings = db.getSettings();

    const foundOrder = orders.find(o => o.id === orderId);
    if (foundOrder) {
      setOrder(foundOrder);
      
      const relatedOrderItems = allOrderItems
        .filter(oi => oi.order_ref === orderId)
        .map(oi => ({
          ...oi,
          item: items.find(item => item.id === oi.item_ref) || null
        }))
        .sort((a, b) => {
          const codeA = a.item?.product_code || '';
          const codeB = b.item?.product_code || '';
          return codeA.localeCompare(codeB);
        });
      
      setOrderItems(relatedOrderItems);
      setWhatsappNumber(settings.default_whatsapp_number || '');
    }
  }, [invoiceId]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const createPDF = async () => {
    if (!order) return null;

    try {
      // Create canvas for PDF generation
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      // Calculate required height based on number of items
      const baseHeight = 600;
      const itemHeight = 40;
      const extraHeight = orderItems.length * itemHeight;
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
      const numCol = 50; // رقم
      const nameCol = tableWidth - 150; // اسم المنتج
      const qtyCol = 100; // الكمية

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
      orderItems.forEach((orderItem, index) => {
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
      ctx.fillText(`عدد المواد المختارة: ${orderItems.length}   |   إجمالي البنود: ${order.total}`, canvas.width / 2, y);

      // Convert to blob
      return new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => {
          resolve(blob);
        }, 'image/jpeg', 0.9);
      });
    } catch (error) {
      console.error('خطأ في إنشاء الفاتورة:', error);
      return null;
    }
  };

  const shareViaWhatsApp = async () => {
    const pdfBlob = await createPDF();
    if (!pdfBlob) {
      alert('حدث خطأ في إنشاء الفاتورة');
      return;
    }

    try {
      const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile && navigator.share) {
        // الطريقة الأولى: استخدام Share API على الهواتف
        try {
          const file = new File([pdfBlob], `فاتورة-${order?.buyer_name}-${Date.now()}.jpg`, { 
            type: 'image/jpeg',
            lastModified: Date.now()
          });

          await navigator.share({
            title: 'فاتورة ROX',
            text: `🧾 فاتورة ROX\n📅 التاريخ: ${formatDate(order!.created_at)}\n👤 العميل: ${order!.buyer_name}\n\n✨ شكراً لتعاملكم معنا`,
            files: [file]
          });

          alert('✅ تم فتح نافذة المشاركة!\n\n📱 اختر الواتساب لإرسال الفاتورة مباشرة');
          return;

        } catch (shareError) {
          console.log('Share API failed, trying download method:', shareError);
        }
      }

      // الطريقة الثانية: تحميل الملف وفتح الواتساب
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `فاتورة-${order?.buyer_name}-${Date.now()}.jpg`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // فتح الواتساب مع الرسالة
      setTimeout(() => {
        const message = `🧾 فاتورة ROX\n📅 التاريخ: ${formatDate(order!.created_at)}\n👤 العميل: ${order!.buyer_name}\n\n📎 تم تحميل ملف الفاتورة\n📁 ستجد الملف في مجلد التنزيلات\n📱 أرفق الملف مع هذه الرسالة\n\n✨ شكراً لتعاملكم معنا`;
        
        const whatsappUrl = whatsappNumber 
          ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
          : `https://wa.me/?text=${encodeURIComponent(message)}`;
        
        window.open(whatsappUrl, '_blank');
        
        // إرشادات إضافية
        alert(`📱 تم تحميل ملف الفاتورة!\n\n📋 الخطوات التالية:\n1️⃣ تم فتح الواتساب مع النص\n2️⃣ اضغط على زر الإرفاق (📎)\n3️⃣ اختر "مستند" أو "Document"\n4️⃣ ابحث عن ملف الفاتورة في التنزيلات\n5️⃣ أرفق الملف وأرسل الرسالة\n\n✅ ستصل الفاتورة كملف قابل للفتح والطباعة`);
      }, 1000);
      
      URL.revokeObjectURL(url);

    } catch (error) {
      console.error('خطأ في إرسال الفاتورة:', error);
      alert('❌ حدث خطأ في إرسال الفاتورة عبر الواتساب');
    }
  };

  const saveAsImage = async () => {
    const imageBlob = await createPDF();
    if (!imageBlob) {
      alert('حدث خطأ في حفظ الصورة');
      return;
    }

    try {
      // تحسين آلية الحفظ للهواتف
      const url = URL.createObjectURL(imageBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `فاتورة-${order?.buyer_name}-${Date.now()}.jpg`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // رسالة تأكيد محسنة
      alert('✅ تم حفظ الفاتورة بنجاح!\n\n📁 تحقق من مجلد "التنزيلات" أو "الصور"\n📱 يمكنك الآن مشاركتها من الاستديو');
      
      URL.revokeObjectURL(url);

    } catch (error) {
      console.error('خطأ في حفظ الصورة:', error);
      alert('❌ حدث خطأ في حفظ الفاتورة');
    }
  };

  const goBack = () => {
    router.back();
  };

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <p className="text-gray-600">جاري تحميل الفاتورة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm p-4">
        <div className="flex items-center justify-between">
          <button onClick={goBack}>
            <i className="ri-arrow-right-line text-2xl text-gray-600"></i>
          </button>
          <h1 className="text-lg font-bold text-gray-800">الفاتورة</h1>
          <div></div>
        </div>
      </div>

      {/* Invoice Content */}
      <div className="p-4">
        <div id="invoice-content" className="bg-white rounded-2xl p-6 shadow-lg">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-3xl font-['Pacifico'] text-indigo-600 mb-2">ROX</h1>
            <p className="text-gray-600">نظام إدارة المبيعات</p>
          </div>

          {/* Client name and date in one line */}
          <div className="mb-6">
            <div className="flex justify-between items-center text-lg font-bold">
              <span>{order.buyer_name}</span>
              <span suppressHydrationWarning={true}>
                {formatDate(order.created_at)}
              </span>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-6">
            <h3 className="text-lg font-bold mb-4 text-center">المنتجات</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-2 border-gray-300">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 border-2 border-gray-300 text-center font-bold text-gray-700">#</th>
                    <th className="p-3 border-2 border-gray-300 text-center font-bold text-gray-700">اسم المنتج</th>
                    <th className="p-3 border-2 border-gray-300 text-center font-bold text-gray-700">الكمية</th>
                  </tr>
                </thead>
                <tbody>
                  {orderItems.map((item, index) => (
                    <tr key={item.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="p-3 border border-gray-300 text-center font-bold text-indigo-600">
                        {index + 1}
                      </td>
                      <td className="p-3 border border-gray-300 text-right">
                        {item.item ? item.item.name : 'منتج محذوف'}
                        {!item.item && (
                          <span className="text-red-500 text-sm block">تم حذف هذا المنتج من النظام</span>
                        )}
                      </td>
                      <td className="p-3 border border-gray-300 text-center font-bold text-lg">
                        {item.qty}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary in one line */}
          <div className="border-t border-gray-200 pt-4">
            <div className="text-center">
              <span className="text-lg font-bold text-indigo-600">
                عدد المواد المختارة: {orderItems.length}   |   إجمالي البنود: {order.total}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-6 pt-4 border-t border-gray-100">
            <p className="text-gray-600">شكراً لتعاملكم معنا ✨</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-3">
          <button
            onClick={shareViaWhatsApp}
            className="w-full bg-green-500 text-white py-4 rounded-xl text-lg font-bold flex items-center justify-center gap-2 hover:bg-green-600 transition-colors"
          >
            <i className="ri-whatsapp-line text-xl"></i>
            إرسال كصورة عبر واتساب
          </button>

          <button
            onClick={saveAsImage}
            className="w-full bg-blue-500 text-white py-4 rounded-xl text-lg font-bold flex items-center justify-center gap-2 hover:bg-blue-600 transition-colors"
          >
            <i className="ri-download-line text-xl"></i>
            حفظ كصورة في الاستديو
          </button>

          <button
            onClick={goBack}
            className="w-full bg-gray-500 text-white py-4 rounded-xl text-lg font-bold flex items-center justify-center gap-2 hover:bg-gray-600 transition-colors"
          >
            العودة للخلف
          </button>
        </div>
      </div>
    </div>
  );
}
