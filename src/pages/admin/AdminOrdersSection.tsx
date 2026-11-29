import { useMemo, useState } from 'react';
import { Eye, MessageCircle, Printer, Search, X } from 'lucide-react';
import type { Order, OrderStatus } from '../../types/store';
import { adminFetch } from './adminApi';

const STATUS_OPTIONS: { value: OrderStatus; label: string; cls: string }[] = [
  { value: 'new', label: 'جديد', cls: 'bg-amber-100 text-amber-800' },
  { value: 'contacted', label: 'تم التواصل', cls: 'bg-sky-100 text-sky-800' },
  { value: 'preparing', label: 'قيد التجهيز', cls: 'bg-indigo-100 text-indigo-800' },
  { value: 'shipped', label: 'تم الشحن', cls: 'bg-purple-100 text-purple-800' },
  { value: 'completed', label: 'مكتمل', cls: 'bg-emerald-100 text-emerald-800' },
  { value: 'cancelled', label: 'ملغي', cls: 'bg-red-100 text-red-800' },
];

interface AdminOrdersSectionProps {
  orders: Order[];
  token: string;
  onUpdated: (orders: Order[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminOrdersSection({ orders, token, onUpdated, onNotify }: AdminOrdersSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (dateFilter && !o.createdAt.startsWith(dateFilter)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !o.customerName.toLowerCase().includes(q) &&
          !o.customerPhone.includes(q) &&
          !o.orderNumber.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [orders, statusFilter, dateFilter, search]);

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    try {
      const data = await adminFetch<{ orders: Order[] }>(`/api/admin/orders/${orderId}/status`, token, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onUpdated(data.orders);
      if (selectedOrder?.id === orderId) {
        const updated = data.orders.find((o) => o.id === orderId) || null;
        setSelectedOrder(updated);
      }
      onNotify('تم تحديث حالة الطلب');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تحديث الحالة', 'error');
    }
  };

  const formatCustomerWa = (phone: string, orderNumber: string) => {
    const clean = phone.replace(/[^\d]/g, '');
    const intl = clean.startsWith('20') ? clean : clean.startsWith('0') ? `2${clean}` : `20${clean}`;
    const msg = `مرحبًا، معك محمصة عز العرب بخصوص طلبك رقم ${orderNumber}.`;
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1A100D]">إدارة الطلبات</h2>
          <p className="text-xs text-[#2B1712]/65">تحديث الحالات، التواصل عبر واتساب، وطباعة الفواتير.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#2B1712]/45 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="اسم العميل / الهاتف / رقم الطلب"
              className="pr-9 pl-3 py-2 rounded-lg bg-white border border-[#2B1712]/15 text-xs w-60"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white border border-[#2B1712]/15 text-xs font-bold"
          >
            <option value="all">جميع الحالات</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white border border-[#2B1712]/15 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#2B1712]/10 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-12 text-center text-sm text-[#2B1712]/60">لا توجد طلبات مطابقة للبحث الحالي.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#FAF6EE] text-xs text-[#2B1712]/70">
                <tr>
                  <th className="py-3 px-4">رقم الطلب</th>
                  <th className="py-3 px-4">العميل</th>
                  <th className="py-3 px-4">الهاتف</th>
                  <th className="py-3 px-4">المحافظة</th>
                  <th className="py-3 px-4">الإجمالي</th>
                  <th className="py-3 px-4">الحالة</th>
                  <th className="py-3 px-4">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B1712]/10">
                {filtered.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FAF6EE]/50">
                    <td className="py-3 px-4 font-mono text-xs font-bold">{ord.orderNumber}</td>
                    <td className="py-3 px-4 font-bold">{ord.customerName}</td>
                    <td className="py-3 px-4 font-mono text-xs" dir="ltr">
                      {ord.customerPhone}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {ord.governorate} - {ord.area}
                    </td>
                    <td className="py-3 px-4 tabular-nums font-bold">{ord.total} ج.م</td>
                    <td className="py-3 px-4">
                      <select
                        value={ord.status}
                        onChange={(e) => handleStatusChange(ord.id, e.target.value as OrderStatus)}
                        className="px-2.5 py-1 rounded-lg border border-[#2B1712]/15 text-xs font-bold bg-[#FAF6EE]"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          aria-label="تفاصيل الطلب"
                          className="p-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#C49A52]/20"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <a
                          href={formatCustomerWa(ord.customerPhone, ord.orderNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="واتساب العميل"
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details & Printable Invoice Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A100D]/75 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-2xl border border-[#2B1712]/15 shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 bg-[#1A100D] text-[#F2E7D5] flex items-center justify-between no-print">
              <h3 className="font-bold">فاتورة الطلب {selectedOrder.orderNumber}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div className="flex items-start justify-between border-b border-[#2B1712]/10 pb-4">
                <div>
                  <h4 className="font-display-ar text-xl font-bold text-[#1A100D]">عز العرب | EZZ ELARAB COFFEE</h4>
                  <p className="text-xs text-[#2B1712]/65">تاريخ الطلب: {selectedOrder.createdAt}</p>
                </div>
                <span className="font-mono font-bold text-xs bg-[#FAF6EE] px-2.5 py-1 rounded">
                  {selectedOrder.orderNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAF6EE] p-4 rounded-xl">
                <div>
                  <span className="text-[#2B1712]/60 block">اسم العميل</span>
                  <span className="font-bold">{selectedOrder.customerName}</span>
                </div>
                <div>
                  <span className="text-[#2B1712]/60 block">رقم الهاتف</span>
                  <span className="font-bold font-mono" dir="ltr">
                    {selectedOrder.customerPhone}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[#2B1712]/60 block">العنوان</span>
                  <span className="font-bold">
                    {selectedOrder.governorate} - {selectedOrder.area} - {selectedOrder.addressDetails}
                  </span>
                </div>
                {selectedOrder.notes && (
                  <div className="col-span-2">
                    <span className="text-[#2B1712]/60 block">ملاحظات</span>
                    <span>{selectedOrder.notes}</span>
                  </div>
                )}
              </div>

              <table className="w-full text-right text-xs border-t border-b border-[#2B1712]/10">
                <thead className="text-[#2B1712]/65">
                  <tr>
                    <th className="py-2">المنتج</th>
                    <th className="py-2">الوزن</th>
                    <th className="py-2">الكمية</th>
                    <th className="py-2">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2B1712]/10">
                  {selectedOrder.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 font-bold">{item.productName}</td>
                      <td className="py-2.5">{item.weightLabel}</td>
                      <td className="py-2.5 tabular-nums">{item.quantity}</td>
                      <td className="py-2.5 tabular-nums font-bold">{item.lineTotal} ج.م</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums">{selectedOrder.subtotal} ج.م</span>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>الخصم ({selectedOrder.couponCode})</span>
                    <span className="tabular-nums">-{selectedOrder.discountAmount} ج.م</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>الشحن</span>
                  <span className="tabular-nums">{selectedOrder.shippingCost} ج.م</span>
                </div>
                <div className="flex justify-between text-base font-extrabold pt-2 border-t border-[#2B1712]/10">
                  <span>الإجمالي</span>
                  <span className="tabular-nums">{selectedOrder.total} ج.م</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D]"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة الفاتورة</span>
                </button>
                <a
                  href={formatCustomerWa(selectedOrder.customerPhone, selectedOrder.orderNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>فتح محادثة واتساب</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
