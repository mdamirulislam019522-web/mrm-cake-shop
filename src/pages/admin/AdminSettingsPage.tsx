import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ImageManager } from '../../components/admin/ImageManager';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ApiShopSettingsDto,
  fetchAdminShopSettings,
  updateAdminShopSettings,
} from '../../lib/api/settings';

const DEFAULT_FORM_STATE: Omit<ApiShopSettingsDto, 'currency' | 'updatedAt'> = {
  shopName: 'Maison Cake',
  tagline: 'Every Cake Tells a Sweet Story.',
  logoUrl: '',
  brandDescription: '',
  phone: '',
  whatsappNumber: '',
  email: '',
  address: '',
  district: 'Dhaka',
  businessHours: 'Daily: 10:00 AM – 9:00 PM',
  openingTime: '10:00',
  closingTime: '21:00',
  closedDays: 'None',
  deliverySettings: {
    insideDhakaFeePaisa: 12000,
    outsideDhakaFeePaisa: 22000,
    freeDeliveryThresholdPaisa: 350000,
  },
  deliveryAreas: ['Gulshan', 'Banani', 'Dhanmondi', 'Uttara', 'Mirpur', 'Bashundhara'],
  minimumOrderPaisa: 50000,
  deliveryAvailable: true,
  paymentSettings: {
    cashOnDelivery: true,
    bkash: true,
    nagad: true,
  },
  paymentInstructions:
    'For Manual bKash or Nagad, send the order total and provide your Transaction ID at checkout.',
  socialLinks: {
    instagram: '',
    facebook: '',
  },
  defaultLanguage: 'en',
};

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const { updatePassword } = useAuth();

  const [form, setForm] = useState(DEFAULT_FORM_STATE);
  const [areasText, setAreasText] = useState(DEFAULT_FORM_STATE.deliveryAreas.join(', '));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAdminShopSettings()
      .then((data) => {
        if (!active) return;
        setForm({
          shopName: data.shopName,
          tagline: data.tagline,
          logoUrl: data.logoUrl,
          brandDescription: data.brandDescription ?? '',
          phone: data.phone,
          whatsappNumber: data.whatsappNumber,
          email: data.email,
          address: data.address,
          district: data.district,
          businessHours: data.businessHours,
          openingTime: data.openingTime ?? '10:00',
          closingTime: data.closingTime ?? '21:00',
          closedDays: data.closedDays ?? 'None',
          deliverySettings: data.deliverySettings,
          deliveryAreas: data.deliveryAreas ?? [],
          minimumOrderPaisa: data.minimumOrderPaisa ?? 0,
          deliveryAvailable: data.deliveryAvailable ?? true,
          paymentSettings: data.paymentSettings,
          paymentInstructions: data.paymentInstructions ?? '',
          socialLinks: data.socialLinks,
          defaultLanguage: data.defaultLanguage,
        });
        setAreasText((data.deliveryAreas ?? []).join(', '));
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load shop settings.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const parsedAreas = areasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const updated = await updateAdminShopSettings({
        ...form,
        deliveryAreas: parsedAreas,
      });
      setForm({
        shopName: updated.shopName,
        tagline: updated.tagline,
        logoUrl: updated.logoUrl,
        brandDescription: updated.brandDescription,
        phone: updated.phone,
        whatsappNumber: updated.whatsappNumber,
        email: updated.email,
        address: updated.address,
        district: updated.district,
        businessHours: updated.businessHours,
        openingTime: updated.openingTime,
        closingTime: updated.closingTime,
        closedDays: updated.closedDays,
        deliverySettings: updated.deliverySettings,
        deliveryAreas: updated.deliveryAreas,
        minimumOrderPaisa: updated.minimumOrderPaisa,
        deliveryAvailable: updated.deliveryAvailable,
        paymentSettings: updated.paymentSettings,
        paymentInstructions: updated.paymentInstructions,
        socialLinks: updated.socialLinks,
        defaultLanguage: updated.defaultLanguage,
      });
      showToast('Shop settings saved to D1 database.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSaving(true);
    try {
      await updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated. All previous sessions have been invalidated.');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#8A7770] mb-1">
          Storefront Configuration
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
          Shop Settings
        </h1>
        <p className="text-xs text-[#8A7770] mt-1">
          Manage your patisserie brand identity, contact numbers, hours, delivery zones, and payment instructions.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-[#F7EFE8] border border-[#C98F94] rounded-md text-xs text-[#633D3D]">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 space-y-8"
      >
        {loading ? (
          <p className="text-sm text-[#8A7770]">Loading shop configuration...</p>
        ) : (
          <>
            {/* Section 1: Brand Settings */}
            <section className="space-y-4">
              <h2 className="font-serif text-lg font-medium text-[#633D3D] border-b border-[#EDE3DC] pb-2">
                1. Brand Identity
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Shop Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.shopName}
                    onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Brand Tagline
                  </label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Brand Story Summary
                </label>
                <textarea
                  rows={2}
                  value={form.brandDescription}
                  onChange={(e) => setForm({ ...form, brandDescription: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                <ImageManager
                  folder="maison-cake/brand"
                  label="Shop Logo (optional)"
                  images={form.logoUrl ? [form.logoUrl] : []}
                  onChange={(urls) => setForm({ ...form, logoUrl: urls[0] ?? '' })}
                />

                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Default Storefront Language
                  </label>
                  <select
                    value={form.defaultLanguage}
                    onChange={(e) =>
                      setForm({ ...form, defaultLanguage: e.target.value === 'bn' ? 'bn' : 'en' })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  >
                    <option value="en">English (en)</option>
                    <option value="bn">Bengali (bn)</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Section 2: Contact & Business Hours */}
            <section className="space-y-4 pt-4 border-t border-[#EDE3DC]">
              <h2 className="font-serif text-lg font-medium text-[#633D3D] border-b border-[#EDE3DC] pb-2">
                2. Contact & Business Hours
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    required
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Atelier Address
                  </label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Display Business Hours
                  </label>
                  <input
                    type="text"
                    required
                    value={form.businessHours}
                    onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Opening Time
                  </label>
                  <input
                    type="text"
                    value={form.openingTime}
                    onChange={(e) => setForm({ ...form, openingTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Closing Time
                  </label>
                  <input
                    type="text"
                    value={form.closingTime}
                    onChange={(e) => setForm({ ...form, closingTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Closed Days
                  </label>
                  <input
                    type="text"
                    value={form.closedDays}
                    onChange={(e) => setForm({ ...form, closedDays: e.target.value })}
                    placeholder="None or Friday Morning"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>
            </section>

            {/* Section 3: Delivery Settings */}
            <section className="space-y-4 pt-4 border-t border-[#EDE3DC]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE3DC] pb-2">
                <h2 className="font-serif text-lg font-medium text-[#633D3D]">
                  3. Delivery Areas & Fees
                </h2>
                <label className="inline-flex items-center gap-2 text-sm text-[#292321] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.deliveryAvailable}
                    onChange={(e) => setForm({ ...form, deliveryAvailable: e.target.checked })}
                    className="accent-[#633D3D]"
                  />
                  <span>Accepting Delivery Orders</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Inside Dhaka (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={Math.round(form.deliverySettings.insideDhakaFeePaisa / 100)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        deliverySettings: {
                          ...form.deliverySettings,
                          insideDhakaFeePaisa:
                            Math.max(0, Math.round(Number(e.target.value) || 0)) * 100,
                        },
                      })
                    }
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Outside Dhaka (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={Math.round(form.deliverySettings.outsideDhakaFeePaisa / 100)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        deliverySettings: {
                          ...form.deliverySettings,
                          outsideDhakaFeePaisa:
                            Math.max(0, Math.round(Number(e.target.value) || 0)) * 100,
                        },
                      })
                    }
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Free Delivery Over (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={Math.round(form.deliverySettings.freeDeliveryThresholdPaisa / 100)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        deliverySettings: {
                          ...form.deliverySettings,
                          freeDeliveryThresholdPaisa:
                            Math.max(0, Math.round(Number(e.target.value) || 0)) * 100,
                        },
                      })
                    }
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Minimum Order (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={Math.round(form.minimumOrderPaisa / 100)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        minimumOrderPaisa:
                          Math.max(0, Math.round(Number(e.target.value) || 0)) * 100,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Delivery Areas (comma-separated)
                </label>
                <input
                  type="text"
                  value={areasText}
                  onChange={(e) => setAreasText(e.target.value)}
                  placeholder="Gulshan, Banani, Dhanmondi, Uttara, Mirpur"
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>
            </section>

            {/* Section 4: Payments & Social Links */}
            <section className="space-y-4 pt-4 border-t border-[#EDE3DC]">
              <h2 className="font-serif text-lg font-medium text-[#633D3D] border-b border-[#EDE3DC] pb-2">
                4. Payment Options & Social Links
              </h2>
              <div className="flex flex-wrap gap-6 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.paymentSettings.cashOnDelivery}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentSettings: {
                          ...form.paymentSettings,
                          cashOnDelivery: e.target.checked,
                        },
                      })
                    }
                    className="accent-[#633D3D]"
                  />
                  <span>Cash on Delivery</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.paymentSettings.bkash}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentSettings: { ...form.paymentSettings, bkash: e.target.checked },
                      })
                    }
                    className="accent-[#633D3D]"
                  />
                  <span>Manual bKash Verification</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.paymentSettings.nagad}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentSettings: { ...form.paymentSettings, nagad: e.target.checked },
                      })
                    }
                    className="accent-[#633D3D]"
                  />
                  <span>Manual Nagad Verification</span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Public Payment Instructions (displayed at checkout)
                </label>
                <textarea
                  rows={2}
                  value={form.paymentInstructions}
                  onChange={(e) => setForm({ ...form, paymentInstructions: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={form.socialLinks.instagram}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        socialLinks: { ...form.socialLinks, instagram: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    value={form.socialLinks.facebook}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        socialLinks: { ...form.socialLinks, facebook: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
                  />
                </div>
              </div>
            </section>

            <div className="flex justify-end pt-2 border-t border-[#EDE3DC]">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors disabled:opacity-60 inline-flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save Shop Settings'}</span>
              </button>
            </div>
          </>
        )}
      </form>

      {/* Change Password Card */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2 className="font-serif text-xl font-medium text-[#633D3D]">
            Change Administrator Password
          </h2>
          <p className="text-xs text-[#8A7770] mt-1">
            Updating your password immediately revokes all older active sessions.
          </p>
        </div>

        {pwError && (
          <div className="p-3 bg-[#F7EFE8] border border-[#C98F94] rounded text-xs text-[#633D3D]">
            {pwError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#633D3D] mb-1.5">
              New Password (min 12 chars, mixed + symbol)
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pwSaving}
            className="px-6 py-2.5 border border-[#633D3D] text-[#633D3D] text-sm font-medium rounded-md hover:bg-[#F7EFE8] transition-colors disabled:opacity-60"
          >
            {pwSaving ? 'Updating Password...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
