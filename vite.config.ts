import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import http from 'http';
import https from 'https';
import path from 'path';
import {defineConfig, Plugin} from 'vite';

const PUBLIC_OFFLINE_FALLBACK_SHOP = {
  shopName: 'Maison Cake',
  tagline: 'Artisanal Patisserie & Custom Celebrations',
  logoUrl: '',
  brandDescription:
    'Handcrafted celebration cakes, petite bento creations, and artisanal pastries baked fresh to order in Bangladesh.',
  phone: '+880 1700-000000',
  whatsappNumber: '+880 1700-000000',
  email: 'atelier@maisoncake.com.bd',
  address: 'House 14, Road 11, Banani, Dhaka 1213',
  district: 'Dhaka',
  businessHours: 'Daily, 10:00 AM – 9:00 PM',
  openingTime: '10:00',
  closingTime: '21:00',
  closedDays: '',
  deliverySettings: {
    insideDhakaFeePaisa: 12000,
    outsideDhakaFeePaisa: 25000,
    freeDeliveryThresholdPaisa: 400000,
  },
  deliveryAreas: ['Banani', 'Gulshan', 'Dhanmondi', 'Uttara', 'Bashundhara R/A', 'Mirpur'],
  minimumOrderPaisa: 0,
  deliveryAvailable: true,
  paymentSettings: {
    cashOnDelivery: true,
    bkash: true,
    nagad: true,
  },
  paymentInstructions:
    'For Manual bKash or Nagad orders, send your order total and enter your Transaction ID below. Our atelier confirms every transfer before baking.',
  socialLinks: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
  },
  currency: 'BDT',
  defaultLanguage: 'en',
};

function devApiProxyWithOfflineFallback(): Plugin {
  return {
    name: 'dev-api-proxy-fallback',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const reqUrl = req.url || '';
        if (reqUrl !== '/api' && !reqUrl.startsWith('/api/')) {
          next();
          return;
        }

        const targetBase = process.env.VITE_DEV_API_PROXY_TARGET || 'http://127.0.0.1:8787';
        const targetUrl = new URL(reqUrl, targetBase);
        const transport = targetUrl.protocol === 'https:' ? https : http;

        const proxyReq = transport.request(
          targetUrl,
          {
            method: req.method,
            headers: {
              ...req.headers,
              host: targetUrl.host,
            },
            timeout: 3000,
          },
          (proxyRes) => {
            if (res.headersSent) return;
            res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
            proxyRes.pipe(res);
          }
        );

        proxyReq.on('timeout', () => {
          proxyReq.destroy(new Error('API proxy request timed out'));
        });

        proxyReq.on('error', () => {
          if (res.headersSent) {
            res.end();
            return;
          }

          const method = (req.method || 'GET').toUpperCase();
          const pathname = reqUrl.split('?')[0];

          if (method === 'GET') {
            let fallbackData: unknown = null;
            if (pathname === '/api/public/products') {
              fallbackData = {products: []};
            } else if (pathname === '/api/public/categories') {
              fallbackData = {categories: []};
            } else if (pathname === '/api/public/banners') {
              fallbackData = {banners: []};
            } else if (pathname === '/api/public/reviews') {
              fallbackData = {reviews: []};
            } else if (pathname === '/api/public/shop') {
              fallbackData = PUBLIC_OFFLINE_FALLBACK_SHOP;
            }

            if (fallbackData !== null) {
              res.writeHead(200, {'Content-Type': 'application/json'});
              res.end(JSON.stringify({success: true, data: fallbackData}));
              return;
            }
          }

          res.writeHead(503, {'Content-Type': 'application/json'});
          res.end(
            JSON.stringify({
              success: false,
              error: {
                code: 'WORKER_UNAVAILABLE',
                message:
                  'Backend API is unreachable. Start the Cloudflare Worker (`wrangler dev`) or configure VITE_API_BASE_URL.',
              },
            })
          );
        });

        const method = (req.method || 'GET').toUpperCase();
        if (method === 'GET' || method === 'HEAD') {
          proxyReq.end();
        } else {
          req.pipe(proxyReq);
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      devApiProxyWithOfflineFallback(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
