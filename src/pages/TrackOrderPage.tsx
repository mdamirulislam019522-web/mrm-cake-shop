import { useEffect, useState } from 'react';
import { AlertCircle, Check, PackageSearch } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { SeoHead } from '../components/common/SeoHead';
import { DEMO_TRACKED_ORDERS } from '../data/adminMock';
import { ApiClientError } from '../lib/api/client';
import {
  ApiOrderItemDto,
  ApiOrderStatusHistoryDto,
  ApiOrderSummaryDto,
  trackPublicOrder,
} from '../lib/api/orders';
import { formatBDT } from '../lib/format';
import { paisaToBdt } from '../lib/storefront';
import { DemoOrderTracking, OrderStatus } from '../types';

const STATUS_SEQUENCE: { status: OrderStatus; label: string; defaultNote: string }[] = [
  { status: 'Pending', label: 'Order Placed', defaultNote: 'We have received your cake order.' },
  { status: 'Confirmed', label: 'Confirmed by Atelier', defaultNote: 'Confirmed and scheduled in our kitchen.' },
  { status: 'Preparing', label: 'Baking & Decorating', defaultNote: 'Freshly baked and hand-piped by our pastry chefs.' },
  { status: 'Ready for Delivery', label: 'Ready for Dispatch', defaultNote: 'Chilled and boxed in signature patisserie packaging.' },
  { status: 'Out for Delivery', label: 'Out for Delivery', defaultNote: 'Our temperature-controlled rider is on the way.' },
  { status: 'Delivered', label: 'Delivered', defaultNote: 'Delivered safely to your doorstep.' },
];

interface LiveTrackedResult {
  kind: 'live';
  order: ApiOrderSummaryDto;
  items: ApiOrderItemDto[];
  statusHistory: ApiOrderStatusHistoryDto[];
}

interface DemoTrackedResult {
  kind: 'demo';
  demo: DemoOrderTracking;
}

type TrackedResult = LiveTrackedResult | DemoTrackedResult;

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const initialOrderNum = searchParams.get('orderNumber') || '';
  const initialPhone = searchParams.get('phone') || '';

  const [orderIdInput, setOrderIdInput] = useState(initialOrderNum);
  const [mobileInput, setMobileInput] = useState(initialPhone);
  const [result, setResult] = useState<TrackedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const runTrackLookup = async (orderNumberRaw: string, phoneRaw: string) => {
    const idNorm = orderNumberRaw.trim().toUpperCase();
    const mobileNorm = phoneRaw.replace(/[\s\-()]/g, '');

    if (!idNorm || !mobileNorm) {
      setErrorMsg('Please enter both your Order ID and Mobile Number.');
      setResult(null);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const data = await trackPublicOrder(idNorm, mobileNorm);
      setResult({ kind: 'live', ...data });
    } catch (err) {
      // Fall back to sample tracking records only when the backend API is unreachable
      const isApiResponseError = err instanceof ApiClientError && err.status > 0;
      if (!isApiResponseError) {
        const demoMatch = DEMO_TRACKED_ORDERS.find(
          (o) => o.orderId.toUpperCase() === idNorm && o.mobile === mobileNorm
        );
        if (demoMatch) {
          setResult({ kind: 'demo', demo: demoMatch });
          setLoading(false);
          return;
        }
      }

      setResult(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No matching order found for that Order ID and mobile number.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNum && initialPhone) {
      void runTrackLookup(initialOrderNum, initialPhone);
    }
  }, [initialOrderNum, initialPhone]);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    void runTrackLookup(orderIdInput, mobileInput);
  };

  const renderLiveOrder = (data: LiveTrackedResult) => {
    const { order, items, statusHistory } = data;
    const isCancelled = order.orderStatus === 'Cancelled';
    const currentIdx = STATUS_SEQUENCE.findIndex((s) => s.status === order.orderStatus);
    const itemsSummary = items
      .map((i) => `${i.productName} (${i.size}) × ${i.quantity}`)
      .join(', ');

    return (
      <div className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EDE3DC]">
          <div>
            <p className="text-xs text-[#8A7770] mb-1">
              Order {order.orderNumber} · {order.paymentMethod} ({order.paymentStatus})
            </p>
            <h2 className="font-serif text-2xl font-medium text-[#633D3D]">
              {itemsSummary || 'Maison Cake Order'}
            </h2>
            <p className="text-xs text-[#8A7770] mt-1">
              Delivering to {order.customerName}, {order.area}, {order.district} · Scheduled{' '}
              {order.deliveryDate} ({order.deliveryTime})
            </p>
          </div>
          <div className="sm:text-right tabular-nums shrink-0">
            <span className="text-xs text-[#8A7770] block">Order Total</span>
            <span className="text-xl font-semibold text-[#292321]">
              {formatBDT(paisaToBdt(order.totalPaisa))}
            </span>
          </div>
        </div>

        {isCancelled ? (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md flex items-start gap-3 text-sm text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">This order has been cancelled.</p>
              {statusHistory[statusHistory.length - 1]?.note && (
                <p className="text-xs mt-1">{statusHistory[statusHistory.length - 1].note}</p>
              )}
            </div>
          </div>
        ) : (
          <ol className="space-y-5">
            {STATUS_SEQUENCE.map((step, index) => {
              const completed = index <= currentIdx;
              const isCurrent = index === currentIdx;
              const historyEntry = [...statusHistory]
                .reverse()
                .find((h) => h.newStatus === step.status);

              return (
                <li key={step.status} className="flex items-start gap-4">
                  <div
                    className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 border text-xs font-semibold tabular-nums ${
                      completed
                        ? 'bg-[#633D3D] border-[#633D3D] text-[#FFF9F3]'
                        : 'bg-[#FFF9F3] border-[#EDE3DC] text-[#8A7770]'
                    }`}
                  >
                    {completed ? <Check className="w-3.5 h-3.5" /> : index + 1}
                  </div>
                  <div className="flex-1 pb-4 border-b border-[#EDE3DC] last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`font-sans text-sm font-semibold ${
                          isCurrent
                            ? 'text-[#633D3D]'
                            : completed
                            ? 'text-[#292321]'
                            : 'text-[#8A7770]'
                        }`}
                      >
                        {step.label}
                        {isCurrent && (
                          <span className="ml-2 text-xs font-normal text-[#C98F94]">
                            Current Stage
                          </span>
                        )}
                      </h3>
                      {historyEntry && (
                        <span className="text-xs text-[#8A7770] tabular-nums">
                          {new Date(historyEntry.createdAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8A7770] mt-1">
                      {historyEntry?.note || step.defaultNote}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    );
  };

  const renderDemoOrder = (demo: DemoOrderTracking) => {
    const currentIdx = STATUS_SEQUENCE.findIndex((s) => s.status === demo.currentStatus);
    return (
      <div className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EDE3DC]">
          <div>
            <p className="text-xs text-[#8A7770] mb-1">
              Order {demo.orderId} · {demo.paymentMethod}
            </p>
            <h2 className="font-serif text-2xl font-medium text-[#633D3D]">
              {demo.itemsSummary}
            </h2>
            <p className="text-xs text-[#8A7770] mt-1">
              Delivering to {demo.customerName}, {demo.area}, {demo.district} · Est.{' '}
              {demo.estimatedDelivery}
            </p>
          </div>
          <div className="sm:text-right tabular-nums">
            <span className="text-xs text-[#8A7770] block">Order Total</span>
            <span className="text-xl font-semibold text-[#292321]">
              {formatBDT(demo.totalAmount)}
            </span>
          </div>
        </div>

        <ol className="space-y-5">
          {demo.steps.map((step, index) => {
            const completed = index <= currentIdx;
            const isCurrent = index === currentIdx;
            return (
              <li key={step.status} className="flex items-start gap-4">
                <div
                  className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 border text-xs font-semibold tabular-nums ${
                    completed
                      ? 'bg-[#633D3D] border-[#633D3D] text-[#FFF9F3]'
                      : 'bg-[#FFF9F3] border-[#EDE3DC] text-[#8A7770]'
                  }`}
                >
                  {completed ? <Check className="w-3.5 h-3.5" /> : index + 1}
                </div>
                <div className="flex-1 pb-4 border-b border-[#EDE3DC] last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`font-sans text-sm font-semibold ${
                        isCurrent ? 'text-[#633D3D]' : completed ? 'text-[#292321]' : 'text-[#8A7770]'
                      }`}
                    >
                      {step.label}
                      {isCurrent && (
                        <span className="ml-2 text-xs font-normal text-[#C98F94]">
                          Current Stage
                        </span>
                      )}
                    </h3>
                    {step.timeLabel && (
                      <span className="text-xs text-[#8A7770] tabular-nums">
                        {step.timeLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8A7770] mt-1">{step.note}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  };

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title="Track Order"
        description="Check live preparation and delivery updates for your Maison Cake order."
        noIndex
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Order Status
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-2">
            Track Your Cake Order
          </h1>
          <p className="text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Enter your Order ID and mobile number to follow preparation, baking, and chilled doorstep delivery.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <form
          onSubmit={handleTrack}
          className="bg-white border border-[#EDE3DC] rounded-lg p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="track-id" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                Order ID
              </label>
              <input
                id="track-id"
                type="text"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                placeholder="e.g. MC-261127-A4F1"
                className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
              />
            </div>

            <div>
              <label htmlFor="track-mobile" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                Customer Mobile Number
              </label>
              <input
                id="track-mobile"
                type="tel"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#8A7770]">
              Both Order ID and the recipient mobile number are required for privacy.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors disabled:opacity-50"
            >
              <PackageSearch className="w-4 h-4" />
              <span>{loading ? 'Looking up...' : 'Track Order'}</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 font-medium pt-1">{errorMsg}</p>
          )}
        </form>

        {result?.kind === 'live' && renderLiveOrder(result)}
        {result?.kind === 'demo' && renderDemoOrder(result.demo)}
      </div>
    </div>
  );
}
