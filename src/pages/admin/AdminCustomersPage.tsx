import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { ApiCustomerDirectoryDto, fetchAdminCustomers } from '../../lib/api/orders';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<ApiCustomerDirectoryDto[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminCustomers(search.trim() || undefined);
      setCustomers(list);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load customer records.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
            Order Directory
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
            Customers ({customers.length})
          </h1>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#8A7770] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or phone..."
            className="pl-9 pr-3 py-2 bg-white border border-[#EDE3DC] rounded-md text-sm w-64"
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
          <p className="p-6 text-sm text-[#8A7770]">Loading operational customer directory...</p>
        ) : customers.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-medium text-[#633D3D]">No customer records yet</p>
            <p className="text-xs text-[#8A7770]">
              Customer records appear automatically from verified storefront orders.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#EDE3DC] bg-[#F7EFE8]/60 text-xs text-[#8A7770]">
                  <th className="py-3.5 px-4 font-medium">Customer Name</th>
                  <th className="py-3.5 px-4 font-medium">Phone</th>
                  <th className="py-3.5 px-4 font-medium text-right">Total Orders</th>
                  <th className="py-3.5 px-4 font-medium text-right">Delivered</th>
                  <th className="py-3.5 px-4 font-medium text-right">Latest Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE3DC]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FFF9F3]">
                    <td className="py-3.5 px-4 font-medium text-[#292321]">{c.fullName}</td>
                    <td className="py-3.5 px-4 text-[#8A7770] tabular-nums">{c.phone}</td>
                    <td className="py-3.5 px-4 text-right font-medium text-[#633D3D] tabular-nums">
                      {c.totalOrders}
                    </td>
                    <td className="py-3.5 px-4 text-right text-[#292321] tabular-nums">
                      {c.completedOrders}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-[#8A7770] tabular-nums">
                      {c.latestOrderAt
                        ? new Date(c.latestOrderAt).toLocaleDateString('en-GB')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
