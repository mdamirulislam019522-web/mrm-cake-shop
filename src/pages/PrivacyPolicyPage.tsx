import { SeoHead } from '../components/common/SeoHead';
import { useStorefront } from '../context/StorefrontContext';

export function PrivacyPolicyPage() {
  const { shopSettings } = useStorefront();

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title="Privacy Policy"
        description={`Read how ${shopSettings.shopName} handles customer order details, delivery addresses, payment verification references, and browser storage.`}
      />

      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Customer Care & Data Stewardship
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-2">
            Privacy Policy
          </h1>
          <p className="text-xs text-[#8A7770]">
            How {shopSettings.shopName} collects, uses, and safeguards your order information.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-10 space-y-6 text-sm text-[#292321]/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#633D3D]">
              1. Information Collected for Orders
            </h2>
            <p>
              When placing a cake order or submitting a custom cake inquiry, we collect the contact details you provide—including your name, Bangladesh mobile number, delivery district and address, preferred delivery slot, cake inscription notes, and any manual bKash or Nagad transaction reference ID.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#633D3D]">
              2. How Information Is Used
            </h2>
            <p>
              Your order details are used solely to bake and decorate your cake to specification, verify manual mobile payment references, coordinate chilled doorstep delivery, and allow you to track live order status using your Order ID and phone number.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#633D3D]">
              3. Browser Storage & Essential Session Cookies
            </h2>
            <p>
              Your shopping bag and saved wishlist selections are persisted locally in your browser so items remain intact across page refreshes. Storefront visitors are not tracked across third-party advertising networks; strictly necessary HttpOnly session cookies are used only for authenticated shop administration.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#633D3D]">
              4. Contact Regarding Privacy
            </h2>
            <p>
              For questions or correction requests regarding an order record, please contact {shopSettings.shopName} at{' '}
              <span className="font-medium text-[#633D3D]">{shopSettings.email}</span> or call{' '}
              <span className="font-medium text-[#633D3D]">{shopSettings.phone}</span>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
