import { useCallback, useEffect, useState } from 'react';
import { Eye, Loader2, Search, X } from 'lucide-react';
import { Pagination } from '../../components/common/Pagination';
import { useToast } from '../../context/ToastContext';
import {
  ApiAdminOrderDetailsDto,
  ApiOrderSummaryDto,
  fetchAdminOrderDetails,
  fetchAdminOrders,
  OrderStatusType,
  PaymentStatusType,
  updateAdminOrderStatus,
  verifyAdminOrderPayment,
} from '../../lib/api/orders';
import { formatBDT } from '../../lib/format';

const ALL_ORDER_STATUSES: OrderStatusType[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const ALLOWED_TRANSITIONS: Record<string, OrderStatusType[]> = {
  Pending: ['Pending', 'Confirmed', 'Preparing', 'Cancelled'],
  Confirmed: ['Confirmed', 'Preparing', 'Ready for Delivery', 'Cancelled'],
  Preparing: ['Preparing', 'Ready for Delivery', 'Out for Delivery', 'Cancelled'],
  'Ready for Delivery': ['Ready for Delivery', 'Out for Delivery', 'Delivered', 'Cancelled'],
  'Out for Delivery': ['Out for Delivery', 'Delivered', 'Cancelled'],
  Delivered: ['Delivered'],
  Cancelled: ['Cancelled'],
};

const PAYMENT_STATUSES: PaymentStatusType[] = [
  'Unpaid',
  'Pending Verification',
  'Paid',
  'Failed',
  'Refunded',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<ApiOrderSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  const [details, setDetails] = useState<ApiAdminOrderDetailsDto | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // Order status form
  const [nextStatus, setNextStatus] = useState<OrderStatusType>('Pending');
  const [internalNotes, setInternalNotes] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Payment verification form
  const [nextPayStatus, setNextPayStatus] = useState<PaymentStatusType>('Unpaid');
  const [txRef, setTxRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [savingPay, setSavingPay] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminOrders({
        search: search.trim() || undefined,
        status: statusFilter,
        date: dateFilter || undefined,
      });
      setOrders(list);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, dateFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, dateFilter]);

  useEffect(() => {
    if (!details) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetails(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [details]);

  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = orders.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const syncDrawerState = (data: ApiAdminOrderDetailsDto) => {
    setDetails(data);
    setNextStatus(data.order.orderStatus as OrderStatusType);
    setInternalNotes(data.order.internalNotes ?? '');
    setStatusNote('');
    setNextPayStatus(data.order.paymentStatus as PaymentStatusType);
    setTxRef(data.paymentTransactions[0]?.transactionReference ?? '');
    setPayNotes(data.paymentTransactions[0]?.notes ?? '');
  };

  const openOrderDrawer = async (orderId: string) => {
    setDrawerLoading(true);
    try {
      const data = await fetchAdminOrderDetails(orderId);
      syncDrawerState(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load order details.');
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleSaveOrderStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details) return;
    setSavingStatus(true);
    try {
      const updated = await updateAdminOrderStatus(details.order.id, {
        orderStatus: nextStatus,
        internalNotes,
        note: statusNote.trim() || undefined,
      });
      syncDrawerState(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.order.id ? updated.order : o)));
      showToast(`Order ${updated.order.orderNumber} updated to ${updated.order.orderStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details) return;
    setSavingPay(true);
    try {
      const updated = await verifyAdminOrderPayment(details.order.id, {
        paymentStatus: nextPayStatus,
        transactionReference: txRef.trim(),
        notes: payNotes.trim(),
      });
      syncDrawerState(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.order.id ? updated.order : o)));
      showToast(`Payment status saved as ${updated.order.paymentStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to verify payment.');
    } finally {
      setSavingPay(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
            Fulfillment & Payments
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
            Orders ({orders.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8A7770] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order ID, name, or phone..."
              className="pl-9 pr-3 py-2 bg-white border border-[#EDE3DC] rounded-md text-xs sm:text-sm w-56"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-[#EDE3DC] rounded-md text-xs sm:text-sm"
          >
            <option value="All">All Statuses</option>
            {ALL_ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-[#EDE3DC] rounded-md text-xs sm:text-sm"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-[#F7EFE8] border border-[#C98F94] rounded-md text-xs text-[#633D3D]">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border border-[#EDE3DC] rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-[#8A7770]">Loading orders from D1...</p>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-medium text-[#633D3D]">No matching orders found</p>
            <p className="text-xs text-[#8A7770]">
              Try clearing your search filters or wait for new customer checkouts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#EDE3DC] bg-[#F7EFE8]/60 text-xs text-[#8A7770]">
                  <th className="py-3.5 px-4 font-medium">Order ID</th>
                  <th className="py-3.5 px-4 font-medium">Customer</th>
                  <th className="py-3.5 px-4 font-medium">Delivery</th>
                  <th className="py-3.5 px-4 font-medium">Payment</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium text-right">Total</th>
                  <th className="py-3.5 px-4 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE3DC]">
                {paginatedOrders.map((order) => (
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
                      <span className="block text-[#292321] tabular-nums">{order.deliveryDate}</span>
                      <span>{order.area}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span className="block text-[#292321]">{order.paymentMethod}</span>
                      <span className="text-[#8A7770]">{order.paymentStatus}</span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 text-xs border border-[#EDE3DC] bg-[#F7EFE8] text-[#633D3D] rounded-sm">
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-[#292321] tabular-nums whitespace-nowrap">
                      {formatBDT(order.totalPaisa / 100)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openOrderDrawer(order.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#EDE3DC] rounded text-xs font-medium text-[#633D3D] hover:bg-[#F7EFE8]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!loading && orders.length > PAGE_SIZE && (
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={orders.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="orders"
        />
      )}

      {/* Order Details & Payment Verification Slide-Over Drawer */}
      {(drawerLoading || details) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#292321]/45 flex justify-end"
          onClick={() => setDetails(null)}
        >
          <div
            className="w-full max-w-xl bg-[#FFF9F3] h-full border-l border-[#EDE3DC] p-6 overflow-y-auto space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            {drawerLoading || !details ? (
              <div className="py-16 text-center text-sm text-[#8A7770]">
                Loading order details...
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-[#EDE3DC]">
                  <div>
                    <span className="text-xs text-[#8A7770]">Order Details</span>
                    <h2 className="font-serif text-xl font-medium text-[#633D3D] tabular-nums">
                      {details.order.orderNumber}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetails(null)}
                    aria-label="Close drawer"
                    className="p-1.5 text-[#8A7770] hover:text-[#292321]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Customer & Delivery */}
                <div className="bg-white border border-[#EDE3DC] rounded-lg p-4 space-y-1.5 text-sm">
                  <p className="font-medium text-[#292321]">{details.order.customerName}</p>
                  <p className="text-xs text-[#8A7770] tabular-nums">{details.order.customerPhone}</p>
                  <p className="text-xs text-[#292321]/90">
                    {details.order.deliveryAddress}, {details.order.area}, {details.order.district}
                  </p>
                  <p className="text-xs text-[#8A7770]">
                    Requested Delivery: {details.order.deliveryDate} · {details.order.deliveryTime}
                  </p>
                  {details.order.orderNotes && (
                    <p className="text-xs text-[#633D3D] pt-1">
                      Customer Note: &ldquo;{details.order.orderNotes}&rdquo;
                    </p>
                  )}
                </div>

                {/* Immutable Line Items */}
                <div className="bg-white border border-[#EDE3DC] rounded-lg p-4 space-y-3 text-sm">
                  <span className="text-xs font-medium uppercase tracking-wider text-[#8A7770] block">
                    Order Items Snapshot
                  </span>
                  <div className="divide-y divide-[#EDE3DC]">
                    {details.items.map((item) => (
                      <div key={item.id} className="py-2.5 flex justify-between gap-3">
                        <div>
                          <p className="font-medium text-[#292321]">
                            {item.productName} × {item.quantity}
                          </p>
                          <p className="text-xs text-[#8A7770]">
                            {item.size} · {item.flavour} · {item.eggType}
                          </p>
                        </div>
                        <span className="font-medium tabular-nums text-[#292321]">
                          {formatBDT(item.lineTotalPaisa / 100)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[#EDE3DC] space-y-1 text-xs">
                    <div className="flex justify-between text-[#8A7770]">
                      <span>Subtotal</span>
                      <span className="tabular-nums">
                        {formatBDT(details.order.subtotalPaisa / 100)}
                      </span>
                    </div>
                    {details.order.discountPaisa > 0 && (
                      <div className="flex justify-between text-[#633D3D]">
                        <span>
                          Discount {details.order.couponCode ? `(${details.order.couponCode})` : ''}
                        </span>
                        <span className="tabular-nums">
                          -{formatBDT(details.order.discountPaisa / 100)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#8A7770]">
                      <span>Delivery Charge</span>
                      <span className="tabular-nums">
                        {formatBDT(details.order.deliveryChargePaisa / 100)}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold text-sm text-[#292321] pt-1 border-t border-[#EDE3DC]">
                      <span>Total</span>
                      <span className="tabular-nums">
                        {formatBDT(details.order.totalPaisa / 100)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Order Status Transition Form */}
                <form
                  onSubmit={handleSaveOrderStatus}
                  className="bg-white border border-[#EDE3DC] rounded-lg p-4 space-y-3"
                >
                  <h3 className="font-serif text-base font-medium text-[#633D3D]">
                    Update Order Status
                  </h3>
                  <div>
                    <label className="block text-xs text-[#8A7770] mb-1">
                      Next Allowed Status
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as OrderStatusType)}
                      className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                    >
                      {(ALLOWED_TRANSITIONS[details.order.orderStatus] ?? ALL_ORDER_STATUSES).map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[#8A7770] mb-1">
                      Status History Note (optional)
                    </label>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="e.g. Dispatched via chilled courier"
                      className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#8A7770] mb-1">
                      Internal Bakery Notes
                    </label>
                    <textarea
                      rows={2}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingStatus}
                    className="w-full py-2 bg-[#633D3D] text-[#FFF9F3] text-xs font-medium rounded-md hover:bg-[#292321] disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {savingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Order Status</span>
                  </button>
                </form>

                {/* Manual Payment Verification Form */}
                <form
                  onSubmit={handleVerifyPayment}
                  className="bg-white border border-[#EDE3DC] rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-medium text-[#633D3D]">
                      Payment Verification ({details.order.paymentMethod})
                    </h3>
                    <span className="px-2 py-0.5 text-xs bg-[#F7EFE8] border border-[#EDE3DC] text-[#633D3D] rounded-sm">
                      {details.order.paymentStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#8A7770] mb-1">Payment Status</label>
                      <select
                        value={nextPayStatus}
                        onChange={(e) => setNextPayStatus(e.target.value as PaymentStatusType)}
                        className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-xs"
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#8A7770] mb-1">
                        Transaction Reference (bKash/Nagad TxID)
                      </label>
                      <input
                        type="text"
                        value={txRef}
                        onChange={(e) => setTxRef(e.target.value)}
                        placeholder="e.g. TXN8812AB"
                        className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#8A7770] mb-1">
                      Verification Note
                    </label>
                    <input
                      type="text"
                      value={payNotes}
                      onChange={(e) => setPayNotes(e.target.value)}
                      placeholder="e.g. Verified in merchant app"
                      className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingPay}
                    className="w-full py-2 border border-[#633D3D] text-[#633D3D] text-xs font-medium rounded-md hover:bg-[#F7EFE8] disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {savingPay && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Payment Verification</span>
                  </button>
                </form>

                {/* Status History */}
                <div className="bg-white border border-[#EDE3DC] rounded-lg p-4 space-y-2.5">
                  <h3 className="font-serif text-base font-medium text-[#633D3D]">
                    Status History
                  </h3>
                  {details.statusHistory.length === 0 ? (
                    <p className="text-xs text-[#8A7770]">No status history entries yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {details.statusHistory.map((h) => (
                        <div
                          key={h.id}
                          className="text-xs border-b border-[#EDE3DC] pb-2 last:border-0 last:pb-0"
                        >
                          <div className="flex justify-between font-medium text-[#292321]">
                            <span>{h.newStatus}</span>
                            <span className="text-[#8A7770] tabular-nums">
                              {new Date(h.createdAt).toLocaleString('en-GB')}
                            </span>
                          </div>
                          {h.note && <p className="text-[#8A7770] mt-0.5">{h.note}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
