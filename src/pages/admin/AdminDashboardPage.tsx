import { useCallback, useEffect, useState } from 'react';
import {
  CakeSlice,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminDashboardSummaryDto, fetchAdminDashboard } from '../../lib/api/admin';
import { formatBDT } from '../../lib/format';

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const loadSummary = useCallback(async (from?: string, to?: string) => {
    setLoading(true);
    try {
      const data = await fetchAdminDashboard({
        dateFrom: from || undefined,
        dateTo: to || undefined,
      });
      setSummary(data);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(dateFrom, dateTo);
  }, [loadSummary, dateFrom, dateTo]);

  const metrics = summary?.metrics;

  const summaryCards = [
    {
      label: 'Total Orders',
      value: metrics ? String(metrics.totalOrders) : '0',
      sublabel: metrics ? `${metrics.todayOrders} placed today` : 'No orders yet',
      icon: ShoppingBag,
    },
    {
      label: 'Delivered Revenue',
      value: metrics ? formatBDT(metrics.totalRevenuePaisa / 100) : formatBDT(0),
      sublabel: 'Delivered & Paid orders only',
      icon: Sparkles,
    },
    {
      label: 'Pending / Confirmed / Delivered',
      value: metrics
        ? `${metrics.pendingOrders} / ${metrics.confirmedOrders} / ${metrics.deliveredOrders}`
        : '0 / 0 / 0',
      sublabel: 'Order lifecycle pipeline',
      icon: CheckCircle2,
    },
    {
      label: 'Catalog & Custom Inquiries',
      value: metrics ? `${metrics.activeProducts} / ${metrics.totalProducts}` : '0 / 0',
      sublabel: metrics
        ? `${metrics.pendingCustomRequests} pending custom cake(s)`
        : 'Active products / total',
      icon: CakeSlice,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">Overview</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
            Atelier Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="dash-from" className="block text-[11px] text-[#8A7770] mb-1">
              From Date
            </label>
            <input
              id="dash-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2 bg-white border border-[#EDE3DC] rounded-md text-xs text-[#292321]"
            />
          </div>
          <div>
            <label htmlFor="dash-to" className="block text-[11px] text-[#8A7770] mb-1">
              To Date
            </label>
            <input
              id="dash-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2 bg-white border border-[#EDE3DC] rounded-md text-xs text-[#292321]"
            />
          </div>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
              className="px-3 py-2 border border-[#EDE3DC] bg-white rounded-md text-xs text-[#633D3D] hover:bg-[#F7EFE8]"
            >
              Reset
            </button>
          )}
          <Link
            to="/admin/products"
            className="px-4 py-2 bg-[#633D3D] text-[#FFF9F3] text-xs sm:text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
          >
            Manage Products
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-[#F7EFE8] border border-[#C98F94] rounded-md text-xs text-[#633D3D]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-[#EDE3DC] rounded-lg p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[#8A7770]">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="w-4 h-4 text-[#C98F94]" />
              </div>
              <p className="text-2xl font-semibold text-[#292321] tabular-nums">
                {loading ? '...' : card.value}
              </p>
              <p className="text-xs text-[#8A7770]">{card.sublabel}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-[#EDE3DC] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EDE3DC] flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-[#633D3D]">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="text-xs font-medium text-[#633D3D] hover:underline"
            >
              View All Orders
            </Link>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-[#8A7770]">Loading recent orders...</p>
          ) : !summary || summary.recentOrders.length === 0 ? (
            <div className="p-8 text-center space-y-1">
              <p className="text-sm font-medium text-[#633D3D]">No orders placed yet</p>
              <p className="text-xs text-[#8A7770]">
                Verified customer orders from the storefront will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#EDE3DC] bg-[#F7EFE8]/50 text-xs text-[#8A7770]">
                    <th className="py-3 px-4 font-medium">Order</th>
                    <th className="py-3 px-4 font-medium">Customer</th>
                    <th className="py-3 px-4 font-medium">Payment</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE3DC]">
                  {summary.recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FFF9F3]">
                      <td className="py-3.5 px-4 font-medium text-[#633D3D] tabular-nums whitespace-nowrap">
                        {order.orderNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="block text-[#292321]">{order.customerName}</span>
                        <span className="block text-xs text-[#8A7770] tabular-nums">
                          {order.customerPhone}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#8A7770] whitespace-nowrap">
                        {order.paymentMethod} · {order.paymentStatus}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-block px-2.5 py-0.5 text-xs border border-[#EDE3DC] bg-[#F7EFE8] text-[#633D3D] rounded-sm">
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-[#292321] tabular-nums whitespace-nowrap">
                        {formatBDT(order.totalPaisa / 100)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-[#EDE3DC] rounded-lg p-5 space-y-4">
            <h2 className="font-serif text-lg font-medium text-[#633D3D]">
              Order Status Breakdown
            </h2>
            {!summary || summary.statusBreakdown.length === 0 ? (
              <p className="text-xs text-[#8A7770]">No order status activity yet.</p>
            ) : (
              <div className="space-y-3">
                {summary.statusBreakdown.map((row) => (
                  <div key={row.status} className="flex items-center justify-between text-sm">
                    <span className="text-[#292321]">{row.status}</span>
                    <span className="font-semibold text-[#633D3D] tabular-nums">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#EDE3DC] rounded-lg p-5 space-y-4">
            <h2 className="font-serif text-lg font-medium text-[#633D3D]">
              Bestselling Cakes
            </h2>
            {!summary || summary.bestsellingCakes.length === 0 ? (
              <p className="text-xs text-[#8A7770]">
                Bestsellers will calculate automatically once orders are placed.
              </p>
            ) : (
              <div className="space-y-3">
                {summary.bestsellingCakes.map((cake) => (
                  <div
                    key={cake.slug}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#292321] truncate">{cake.name}</p>
                      <p className="text-xs text-[#8A7770] tabular-nums">
                        {cake.units_sold} ordered
                      </p>
                    </div>
                    <span className="font-medium text-[#633D3D] tabular-nums shrink-0">
                      {formatBDT(cake.gross_paisa / 100)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#EDE3DC] rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#633D3D]">
              <ShieldCheck className="w-4 h-4 text-[#C98F94]" />
              <h2 className="font-serif text-lg font-medium">Recent Activity</h2>
            </div>
            {!summary || summary.recentAuditLogs.length === 0 ? (
              <p className="text-xs text-[#8A7770]">No admin mutations logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {summary.recentAuditLogs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="text-xs border-b border-[#EDE3DC] pb-2 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#292321]">{log.actionType}</span>
                      <span className="text-[11px] text-[#8A7770] inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(log.createdAt).toLocaleDateString('en-GB')}
                      </span>
                    </div>
                    <p className="text-[#8A7770] truncate">
                      {log.resourceType} · {log.resourceId}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
