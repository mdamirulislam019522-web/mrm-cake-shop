import { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SeoHead } from '../../components/common/SeoHead';
import { BRAND_CONFIG } from '../../config/brand';
import { useAuth } from '../../context/AuthContext';
import { ApiClientError } from '../../lib/api/client';
import { isValidEmail } from '../../lib/format';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { admin, hasChecked, isChecking, verifySession, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!hasChecked && !isChecking) {
      void verifySession();
    }
  }, [hasChecked, isChecking, verifySession]);

  useEffect(() => {
    if (hasChecked && admin) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [hasChecked, admin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isValidEmail(email)) {
      setErrorMessage('Please enter a valid administrator email address.');
      return;
    }
    if (password.length === 0) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 0 || err.status === 404 || err.status === 503) {
          setErrorMessage(
            'Backend API is unreachable. Start the Cloudflare Worker (`wrangler dev`) or configure VITE_API_BASE_URL.'
          );
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('Unable to complete sign-in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-center px-4 py-12">
      <SeoHead
        title="Shop Admin Sign In"
        description="Authorized shop administration sign-in for Maison Cake."
        noIndex
      />
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="font-serif text-3xl font-semibold text-[#633D3D] inline-block">
            {BRAND_CONFIG.name}
          </Link>
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
            Shop Administration Portal
          </p>
        </div>

        <div className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h1 className="font-serif text-2xl font-medium text-[#633D3D]">
              Administrator Sign In
            </h1>
            <p className="text-xs text-[#8A7770] mt-1">
              Sign in with the shop administrator credentials provisioned for this store.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 bg-[#F7EFE8] border border-[#C98F94] rounded-md flex items-start gap-2.5 text-xs text-[#633D3D]"
            >
              <AlertCircle className="w-4 h-4 text-[#633D3D] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                placeholder="Enter shop admin email"
                className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Enter password"
                  className="w-full pl-3.5 pr-11 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#8A7770] hover:text-[#633D3D]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-[#EDE3DC] flex items-center justify-between text-xs">
            <span className="text-[#8A7770]">HttpOnly Session Protected</span>
            <Link to="/" className="text-[#633D3D] hover:text-[#292321] font-medium">
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
