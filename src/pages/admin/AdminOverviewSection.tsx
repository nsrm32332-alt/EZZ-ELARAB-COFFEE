import type { DashboardStats, OrderStatus } from '../../types/store';

const STATUS_LABELS: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: 'جديد', cls: 'text-amber-800 bg-amber-100' },
  contacted: { label: 'تم التواصل', cls: 'text-sky-800 bg-sky-100' },
  preparing: { label: 'قيد التجهيز', cls: 'text-indigo-800 bg-indigo-100' },
  shipped: { label: 'تم الشحن', cls: 'text-purple-800 bg-purple-100' },
  completed: { label: 'مكتمل', cls: 'text-emerald-800 bg-emerald-100' },
  cancelled: { label: 'ملغي', cls: 'text-red-800 bg-red-100' },
};

export function AdminOverviewSection({ stats }: { stats: DashboardStats | null }) {
  if (!stats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-white border border-[#2B1712]/10 animate-pulse" />
        ))}
      </div>
    );
  }

  const kpis = [
    { label: 'إجمالي المبيعات', value: `${stats.totalSales.toLocaleString('en-US')} ج.م` },
    { label: 'إجمالي الطلبات', value: String(stats.totalOrders) },
    { label: 'الطلبات الجديدة', value: String(stats.newOrders) },
    { label: 'قيد التجهيز', value: String(stats.preparingOrders) },
    { label: 'الطلبات المكتملة', value: String(stats.completedOrders) },
    { label: 'عدد المنتجات', value: String(stats.productCount) },
    { label: 'عدد الأقسام', value: String(stats.categoryCount) },
  ];

  const maxDaySales = Math.max(100, ...stats.salesByDay.map((d) => d.total));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-5 rounded-xl bg-white border border-[#2B1712]/10">
            <p className="text-xs text-[#2B1712]/65 font-semibold">{kpi.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-[#1A100D] tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1A100D]">إحصائيات المبيعات اليومية</h3>
            <span className="text-xs text-[#2B1712]/60">آخر ٧ أيام نشطة</span>
          </div>
          {stats.salesByDay.length === 0 ? (
            <p className="text-sm text-[#2B1712]/60 py-12 text-center">
              ستظهر الرسوم البيانية تلقائيًا عند تسجيل الطلبات الأولى.
            </p>
          ) : (
            <div className="h-52 flex items-end gap-3 pt-4 border-b border-[#2B1712]/10 pb-2">
              {stats.salesByDay.map((day) => {
                const heightPct = Math.max(8, Math.round((day.total / maxDaySales) * 100));
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[11px] font-bold tabular-nums text-[#2B1712]">
                      {day.total}
                    </span>
                    <div
                      className="w-full max-w-[44px] rounded-t-md bg-[#C49A52] transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${day.date}: ${day.total} ج.م (${day.count} طلب)`}
                    />
                    <span className="text-[10px] font-mono text-[#2B1712]/60 truncate max-w-full">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Status Distribution */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-4">
          <h3 className="text-base font-bold text-[#1A100D]">توزيع حالات الطلبات</h3>
          {stats.statusBreakdown.length === 0 ? (
            <p className="text-sm text-[#2B1712]/60 py-12 text-center">لا توجد طلبات مسجلة بعد.</p>
          ) : (
            <div className="space-y-3">
              {stats.statusBreakdown.map((row) => {
                const meta = STATUS_LABELS[row.status] || { label: row.status, cls: 'bg-gray-100 text-gray-800' };
                const pct = stats.totalOrders > 0 ? Math.round((row.count / stats.totalOrders) * 100) : 0;
                return (
                  <div key={row.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{meta.label}</span>
                      <span className="tabular-nums">
                        {row.count} ({pct}٪)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#FAF6EE] overflow-hidden">
                      <div className="h-full bg-[#2B1712]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Latest Orders */}
      <div className="bg-white rounded-xl border border-[#2B1712]/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#2B1712]/10">
          <h3 className="text-base font-bold text-[#1A100D]">أحدث الطلبات</h3>
        </div>
        {stats.latestOrders.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#2B1712]/60">لم تصل أي طلبات حتى الآن.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#FAF6EE] text-xs text-[#2B1712]/70">
                <tr>
                  <th className="py-3 px-4">رقم الطلب</th>
                  <th className="py-3 px-4">العميل</th>
                  <th className="py-3 px-4">الهاتف</th>
                  <th className="py-3 px-4">الإجمالي</th>
                  <th className="py-3 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B1712]/10">
                {stats.latestOrders.map((ord) => {
                  const meta = STATUS_LABELS[ord.status] || { label: ord.status, cls: '' };
                  return (
                    <tr key={ord.id} className="hover:bg-[#FAF6EE]/60">
                      <td className="py-3 px-4 font-mono text-xs font-bold">{ord.orderNumber}</td>
                      <td className="py-3 px-4 font-semibold">{ord.customerName}</td>
                      <td className="py-3 px-4 font-mono text-xs" dir="ltr">
                        {ord.customerPhone}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-bold">{ord.total} ج.م</td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${meta.cls}`}>
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
