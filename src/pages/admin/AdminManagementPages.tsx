import { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { ImageManager } from '../../components/admin/ImageManager';
import { SafeImage } from '../../components/common/SafeImage';
import { useToast } from '../../context/ToastContext';
import {
  ApiBannerDto,
  createAdminBanner,
  deleteAdminBanner,
  fetchAdminBanners,
  updateAdminBanner,
} from '../../lib/api/banners';
import {
  ApiCategoryDto,
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '../../lib/api/categories';
import {
  ApiCouponDto,
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCoupons,
  updateAdminCoupon,
} from '../../lib/api/coupons';
import {
  ApiCustomRequestDto,
  CustomRequestStatusType,
  fetchAdminCustomRequests,
  updateAdminCustomRequest,
} from '../../lib/api/orders';
import {
  ApiReviewDto,
  fetchAdminReviews,
  moderateAdminReview,
} from '../../lib/api/reviews';
import { formatBDT } from '../../lib/format';

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* ============================================================================
 * 1. CATEGORIES MANAGEMENT
 * ==========================================================================*/
export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<ApiCategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiCategoryDto | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAdminCategories();
      setCategories(list);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setSlugEdited(false);
    setDescription('');
    setImages([]);
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: ApiCategoryDto) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugEdited(true);
    setDescription(cat.description);
    setImages(cat.imageUrl ? [cat.imageUrl] : []);
    setSortOrder(String(cat.sortOrder));
    setIsActive(cat.isActive ?? true);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: name.trim(),
      slug: (slug.trim() || slugify(name)).toLowerCase(),
      description: description.trim(),
      imageUrl: images[0] ?? '',
      isActive,
      sortOrder: Math.max(0, Math.round(Number(sortOrder) || 0)),
    };

    try {
      if (editing) {
        const updated = await updateAdminCategory(editing.id, payload);
        setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        showToast(`Category "${updated.name}" updated.`);
      } else {
        const created = await createAdminCategory(payload);
        setCategories((prev) => [...prev, created]);
        showToast(`Category "${created.name}" created.`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: ApiCategoryDto) => {
    try {
      await deleteAdminCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      showToast(`Deleted category "${cat.name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot delete category.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
            Storefront Taxonomy
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
            Categories ({categories.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-[#F7EFE8] border border-[#C98F94] rounded-md text-xs text-[#633D3D]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#8A7770]">Loading categories from D1...</p>
      ) : categories.length === 0 ? (
        <div className="bg-white border border-[#EDE3DC] rounded-lg p-10 text-center space-y-1">
          <p className="text-sm font-medium text-[#633D3D]">No categories created yet</p>
          <p className="text-xs text-[#8A7770]">
            Add categories like Birthday Cakes, Bento Cakes, and Wedding Tiers before creating products.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white border border-[#EDE3DC] rounded-lg overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-[#F7EFE8] relative">
                  <SafeImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                  {!cat.isActive && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[11px] bg-[#292321] text-[#FFF9F3] rounded-sm">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-serif text-lg font-medium text-[#633D3D]">{cat.name}</p>
                    <span className="text-[11px] text-[#8A7770] tabular-nums">
                      {cat.productCount ?? 0} cakes
                    </span>
                  </div>
                  <p className="text-xs text-[#8A7770] line-clamp-2">{cat.description}</p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-[#EDE3DC] flex items-center justify-between text-xs">
                <span className="text-[#8A7770] tabular-nums">Order #{cat.sortOrder}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="p-1.5 text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                    aria-label={`Edit ${cat.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="p-1.5 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#292321]/50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#EDE3DC] rounded-lg p-6 max-h-[90vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EDE3DC] pb-3">
              <h2 className="font-serif text-xl font-medium text-[#633D3D]">
                {editing ? `Edit ${editing.name}` : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#8A7770]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setName(val);
                      if (!slugEdited) setSlug(slugify(val));
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">Slug</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-[#292321] pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Active on Storefront</span>
                </label>
              </div>

              <ImageManager
                folder="maison-cake/categories"
                label="Category Cover Image"
                images={images}
                onChange={setImages}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EDE3DC]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE3DC] rounded-md text-sm text-[#633D3D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#633D3D] text-[#FFF9F3] rounded-md text-sm font-medium disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Category</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. CUSTOM CAKE REQUESTS WORKFLOW
 * ==========================================================================*/
const CUSTOM_STATUS_OPTIONS: CustomRequestStatusType[] = [
  'New',
  'Reviewing',
  'Quoted',
  'Accepted',
  'Rejected',
  'Completed',
];

export function AdminCustomRequestsPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<ApiCustomRequestDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ApiCustomRequestDto | null>(null);
  const [nextStatus, setNextStatus] = useState<CustomRequestStatusType>('New');
  const [internalNotes, setInternalNotes] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAdminCustomRequests()
      .then(setRequests)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : 'Unable to load custom cake requests.')
      )
      .finally(() => setLoading(false));
  }, [showToast]);

  const openModal = (req: ApiCustomRequestDto) => {
    setSelected(req);
    setNextStatus((req.status as CustomRequestStatusType) || 'New');
    setInternalNotes(req.internalNotes ?? '');
    setNoteInput('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const updated = await updateAdminCustomRequest(selected.id, {
        status: nextStatus,
        internalNotes,
        note: noteInput.trim() || undefined,
      });
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setSelected(updated);
      setNoteInput('');
      showToast('Custom request updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update custom request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
          Bespoke Orders
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
          Custom Cake Requests ({requests.length})
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-[#8A7770]">Loading bespoke cake inquiries...</p>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-[#EDE3DC] rounded-lg p-10 text-center space-y-1">
          <p className="text-sm font-medium text-[#633D3D]">No bespoke requests yet</p>
          <p className="text-xs text-[#8A7770]">
            Custom cake inquiries submitted from the storefront will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white border border-[#EDE3DC] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                {req.referenceImageUrl && (
                  <div className="w-16 h-16 rounded bg-[#F7EFE8] overflow-hidden shrink-0">
                    <SafeImage
                      src={req.referenceImageUrl}
                      alt={req.cakeType}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A7770]">
                    <span className="font-semibold text-[#633D3D] tabular-nums">
                      Delivery: {req.deliveryDate}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">{req.phone}</span>
                  </div>
                  <h2 className="font-serif text-lg font-medium text-[#292321]">
                    {req.customerName} — {req.cakeType}
                  </h2>
                  <p className="text-xs text-[#8A7770]">
                    {req.cakeSize} · {req.flavour} · {req.eggType} · {req.deliveryAddress}
                  </p>
                  {req.specialInstructions && (
                    <p className="text-sm text-[#292321]/85 pt-1">{req.specialInstructions}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="px-2.5 py-1 text-xs border border-[#EDE3DC] bg-[#F7EFE8] text-[#633D3D] rounded-sm">
                  {req.status}
                </span>
                <button
                  type="button"
                  onClick={() => openModal(req)}
                  className="px-3.5 py-2 border border-[#EDE3DC] rounded text-xs font-medium text-[#633D3D] hover:bg-[#F7EFE8]"
                >
                  Manage
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#292321]/50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#EDE3DC] rounded-lg p-6 max-h-[90vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EDE3DC] pb-3">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#633D3D]">
                  {selected.customerName}
                </h2>
                <p className="text-xs text-[#8A7770]">
                  {selected.cakeType} · {selected.cakeSize} · {selected.flavour}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 text-[#8A7770]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selected.referenceImageUrl && (
              <div className="aspect-[16/9] bg-[#F7EFE8] rounded overflow-hidden">
                <SafeImage
                  src={selected.referenceImageUrl}
                  alt="Reference inspiration"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as CustomRequestStatusType)}
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                >
                  {CUSTOM_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">
                  Internal Summary / Quote Notes
                </label>
                <textarea
                  rows={2}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Quoted price, tier complexity, WhatsApp follow-up details..."
                  className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">
                  Add Dated Note Entry (optional)
                </label>
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="e.g. Quoted ৳4,800 via WhatsApp"
                  className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              {selected.notes && selected.notes.length > 0 && (
                <div className="bg-[#FFF9F3] border border-[#EDE3DC] rounded p-3 space-y-2">
                  <p className="text-xs font-medium text-[#633D3D]">Atelier Note History</p>
                  {selected.notes.map((n) => (
                    <div key={n.id} className="text-xs text-[#292321] flex justify-between gap-2">
                      <span>{n.note}</span>
                      <span className="text-[#8A7770] shrink-0 tabular-nums">
                        {new Date(n.createdAt).toLocaleDateString('en-GB')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EDE3DC]">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 border border-[#EDE3DC] rounded-md text-sm text-[#633D3D]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#633D3D] text-[#FFF9F3] rounded-md text-sm font-medium disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Update</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. COUPONS CRUD
 * ==========================================================================*/
export function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<ApiCouponDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiCouponDto | null>(null);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderBdt, setMinOrderBdt] = useState('1500');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetchAdminCoupons()
      .then(setCoupons)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : 'Unable to load coupons.')
      )
      .finally(() => setLoading(false));
  }, [showToast]);

  const openAdd = () => {
    setEditing(null);
    setCode('');
    setDiscountType('percentage');
    setDiscountValue('10');
    setMinOrderBdt('1500');
    setExpiresAt('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cp: ApiCouponDto) => {
    setEditing(cp);
    setCode(cp.code);
    setDiscountType(cp.discountType);
    setDiscountValue(
      cp.discountType === 'fixed'
        ? String(Math.round(cp.discountValue / 100))
        : String(cp.discountValue)
    );
    setMinOrderBdt(String(Math.round(cp.minimumOrderPaisa / 100)));
    setExpiresAt(cp.expiresAt ? cp.expiresAt.slice(0, 10) : '');
    setIsActive(cp.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const numericVal = Math.max(1, Math.round(Number(discountValue) || 1));
    const payload = {
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: discountType === 'fixed' ? numericVal * 100 : Math.min(100, numericVal),
      minimumOrderPaisa: Math.max(0, Math.round(Number(minOrderBdt) || 0)) * 100,
      isActive,
      startsAt: null,
      expiresAt: expiresAt ? `${expiresAt}T23:59:59.000Z` : null,
    };

    try {
      if (editing) {
        const updated = await updateAdminCoupon(editing.id, payload);
        setCoupons((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        showToast(`Coupon "${updated.code}" updated.`);
      } else {
        const created = await createAdminCoupon(payload);
        setCoupons((prev) => [created, ...prev]);
        showToast(`Coupon "${created.code}" created.`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (cp: ApiCouponDto) => {
    try {
      const updated = await updateAdminCoupon(cp.id, {
        code: cp.code,
        discountType: cp.discountType,
        discountValue: cp.discountValue,
        minimumOrderPaisa: cp.minimumOrderPaisa,
        isActive: !cp.isActive,
        startsAt: cp.startsAt,
        expiresAt: cp.expiresAt,
      });
      setCoupons((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast(`Coupon ${updated.code} ${updated.isActive ? 'activated' : 'paused'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update coupon.');
    }
  };

  const handleDelete = async (cp: ApiCouponDto) => {
    try {
      await deleteAdminCoupon(cp.id);
      setCoupons((prev) => prev.filter((c) => c.id !== cp.id));
      showToast(`Deleted coupon "${cp.code}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete coupon.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
            Promotions
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
            Coupons ({coupons.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Coupon</span>
        </button>
      </div>

      <div className="bg-white border border-[#EDE3DC] rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-[#8A7770]">Loading coupons...</p>
        ) : coupons.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-medium text-[#633D3D]">No coupons configured yet</p>
            <p className="text-xs text-[#8A7770]">
              Create promotional percentage or fixed BDT discount codes for checkout.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#EDE3DC] bg-[#F7EFE8]/60 text-xs text-[#8A7770]">
                  <th className="py-3.5 px-4 font-medium">Code</th>
                  <th className="py-3.5 px-4 font-medium">Discount</th>
                  <th className="py-3.5 px-4 font-medium">Min Order</th>
                  <th className="py-3.5 px-4 font-medium">Expiry</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE3DC]">
                {coupons.map((cp) => (
                  <tr key={cp.id}>
                    <td className="py-3.5 px-4 font-semibold text-[#633D3D]">{cp.code}</td>
                    <td className="py-3.5 px-4 tabular-nums">
                      {cp.discountType === 'percentage'
                        ? `${cp.discountValue}% Off`
                        : `${formatBDT(cp.discountValue / 100)} Off`}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums">
                      {formatBDT(cp.minimumOrderPaisa / 100)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#8A7770]">
                      {cp.expiresAt ? cp.expiresAt.slice(0, 10) : 'No expiry'}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggle(cp)}
                        className="px-3 py-1 text-xs border border-[#EDE3DC] rounded-sm bg-[#F7EFE8] text-[#633D3D]"
                      >
                        {cp.isActive ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(cp)}
                          className="p-1.5 text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                          aria-label={`Edit ${cp.code}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cp)}
                          className="p-1.5 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                          aria-label={`Delete ${cp.code}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#292321]/50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#EDE3DC] rounded-lg p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EDE3DC] pb-3">
              <h2 className="font-serif text-xl font-medium text-[#633D3D]">
                {editing ? `Edit ${editing.code}` : 'Create Coupon'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#8A7770]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">
                  Coupon Code
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="MAISON10"
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Discount Type
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value === 'fixed' ? 'fixed' : 'percentage')
                    }
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (৳)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    {discountType === 'percentage' ? 'Percent (1–100)' : 'Amount (BDT ৳)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={discountType === 'percentage' ? 100 : 100000}
                    required
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Minimum Order (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minOrderBdt}
                    onChange={(e) => setMinOrderBdt(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Expiry Date (optional)
                  </label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#292321] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#633D3D]"
                />
                <span>Coupon is active</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EDE3DC]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE3DC] rounded-md text-sm text-[#633D3D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#633D3D] text-[#FFF9F3] rounded-md text-sm font-medium disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Coupon</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. REVIEWS MODERATION
 * ==========================================================================*/
export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<ApiReviewDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminReviews()
      .then(setReviews)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : 'Unable to load customer reviews.')
      )
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleToggle = async (rev: ApiReviewDto) => {
    try {
      const updated = await moderateAdminReview(rev.id, !rev.isApproved);
      setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast(updated.isApproved ? 'Review approved for public display.' : 'Review hidden.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update review.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
          Feedback Moderation
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
          Customer Reviews ({reviews.length})
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-[#8A7770]">Loading customer reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="bg-white border border-[#EDE3DC] rounded-lg p-10 text-center space-y-1">
          <p className="text-sm font-medium text-[#633D3D]">No submitted reviews yet</p>
          <p className="text-xs text-[#8A7770]">
            Reviews submitted on cake detail pages require approval here before appearing publicly.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white border border-[#EDE3DC] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[#292321]">{rev.customerName}</span>
                  <span className="text-xs text-[#8A7770]">· {rev.productName || 'Cake'}</span>
                  <span className="inline-flex items-center gap-0.5 text-[#C98F94]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#C98F94]" />
                    ))}
                  </span>
                </div>
                <p className="text-sm text-[#8A7770]">{rev.reviewText}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle(rev)}
                className="px-3.5 py-2 border border-[#EDE3DC] rounded text-xs font-medium text-[#633D3D] bg-[#F7EFE8] hover:bg-[#E8BFC2]/40 shrink-0"
              >
                {rev.isApproved ? 'Approved (Public)' : 'Pending / Hidden'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 5. HOMEPAGE BANNERS CRUD
 * ==========================================================================*/
export function AdminBannersPage() {
  const { showToast } = useToast();
  const [banners, setBanners] = useState<ApiBannerDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiBannerDto | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [buttonText, setButtonText] = useState('Explore Collection');
  const [buttonLink, setButtonLink] = useState('/cakes');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetchAdminBanners()
      .then(setBanners)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : 'Unable to load banners.')
      )
      .finally(() => setLoading(false));
  }, [showToast]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setImages([]);
    setButtonText('Explore Collection');
    setButtonLink('/cakes');
    setSortOrder(String(banners.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (bn: ApiBannerDto) => {
    setEditing(bn);
    setTitle(bn.title);
    setSubtitle(bn.subtitle);
    setImages(bn.imageUrl ? [bn.imageUrl] : []);
    setButtonText(bn.buttonText);
    setButtonLink(bn.buttonLink);
    setSortOrder(String(bn.sortOrder));
    setIsActive(bn.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!images[0]) {
      showToast('Please upload or select a banner image.');
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      imageUrl: images[0],
      buttonText: buttonText.trim() || 'Explore Collection',
      buttonLink: buttonLink.trim() || '/cakes',
      isActive,
      sortOrder: Math.max(0, Math.round(Number(sortOrder) || 0)),
    };

    try {
      if (editing) {
        const updated = await updateAdminBanner(editing.id, payload);
        setBanners((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        showToast(`Banner "${updated.title}" updated.`);
      } else {
        const created = await createAdminBanner(payload);
        setBanners((prev) => [...prev, created]);
        showToast(`Banner "${created.title}" created.`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save banner.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (bn: ApiBannerDto) => {
    try {
      await deleteAdminBanner(bn.id);
      setBanners((prev) => prev.filter((b) => b.id !== bn.id));
      showToast(`Deleted banner "${bn.title}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete banner.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
            Storefront Merchandising
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
            Editorial Banners ({banners.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Banner</span>
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#8A7770]">Loading banners...</p>
      ) : banners.length === 0 ? (
        <div className="bg-white border border-[#EDE3DC] rounded-lg p-10 text-center space-y-1">
          <p className="text-sm font-medium text-[#633D3D]">No custom banners added yet</p>
          <p className="text-xs text-[#8A7770]">
            Add seasonal showcase banners for the storefront homepage.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {banners.map((bn) => (
            <div
              key={bn.id}
              className="bg-white border border-[#EDE3DC] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-24 h-16 rounded bg-[#F7EFE8] overflow-hidden shrink-0">
                  <SafeImage
                    src={bn.imageUrl}
                    alt={bn.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-xs text-[#8A7770] block tabular-nums">
                    Order #{bn.sortOrder} · {bn.isActive ? 'Visible' : 'Draft'}
                  </span>
                  <h2 className="font-serif text-lg font-medium text-[#633D3D] truncate">
                    {bn.title}
                  </h2>
                  <p className="text-xs text-[#8A7770] truncate">
                    {bn.buttonText} → {bn.buttonLink}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(bn)}
                  className="p-2 text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                  aria-label={`Edit ${bn.title}`}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(bn)}
                  className="p-2 text-[#8A7770] hover:text-[#633D3D] hover:bg-[#F7EFE8] rounded"
                  aria-label={`Delete ${bn.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#292321]/50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#EDE3DC] rounded-lg p-6 max-h-[90vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EDE3DC] pb-3">
              <h2 className="font-serif text-xl font-medium text-[#633D3D]">
                {editing ? 'Edit Banner' : 'New Editorial Banner'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#8A7770]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    CTA Text
                  </label>
                  <input
                    type="text"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    CTA Route / Link
                  </label>
                  <input
                    type="text"
                    value={buttonLink}
                    onChange={(e) => setButtonLink(e.target.value)}
                    placeholder="/cakes"
                    className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-[#292321] pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Visible on Homepage</span>
                </label>
              </div>

              <ImageManager
                folder="maison-cake/banners"
                label="Banner Photograph"
                images={images}
                onChange={setImages}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EDE3DC]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE3DC] rounded-md text-sm text-[#633D3D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#633D3D] text-[#FFF9F3] rounded-md text-sm font-medium disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Banner</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
