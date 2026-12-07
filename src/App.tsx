/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/InfoPages';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

function AppRouter() {
  const { route, toast } = useStore();
  const cleanPath = route.split('?')[0].replace(/\/+$/, '') || '/';

  let page: React.ReactNode;

  if (cleanPath === '/') {
    page = <HomePage />;
  } else if (cleanPath === '/shop') {
    page = <ShopPage />;
  } else if (cleanPath.startsWith('/product/')) {
    const slug = decodeURIComponent(cleanPath.slice('/product/'.length));
    page = <ProductDetailPage slug={slug} />;
  } else if (cleanPath === '/checkout') {
    page = <CheckoutPage />;
  } else if (cleanPath.startsWith('/order-confirmation/')) {
    const orderNumber = decodeURIComponent(cleanPath.slice('/order-confirmation/'.length));
    page = <OrderConfirmationPage orderNumber={orderNumber} />;
  } else if (cleanPath === '/track') {
    page = <OrderTrackingPage />;
  } else if (cleanPath === '/account') {
    page = <AccountPage />;
  } else if (cleanPath === '/admin') {
    page = <AdminDashboardPage />;
  } else if (cleanPath === '/about') {
    page = <AboutPage />;
  } else if (cleanPath === '/contact') {
    page = <ContactPage />;
  } else if (cleanPath === '/faq') {
    page = <FaqPage />;
  } else if (cleanPath === '/privacy') {
    page = <PolicyPage type="privacy" />;
  } else if (cleanPath === '/returns') {
    page = <PolicyPage type="returns" />;
  } else if (cleanPath === '/terms') {
    page = <PolicyPage type="terms" />;
  } else {
    page = <HomePage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F0] text-[#202C25]">
      <Navbar />
      <div className="flex-1">{page}</div>
      <Footer />
      <CartDrawer />
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#202C25] text-[#F8F6F0] px-5 py-3 text-xs font-medium shadow-lg border border-[#B59A6A]/40 no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
