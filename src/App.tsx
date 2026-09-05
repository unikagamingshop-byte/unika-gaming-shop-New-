/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SupportChatWidget } from './components/SupportChatWidget';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ToastContainer } from './components/ToastContainer';

import { HomePage } from './pages/HomePage';
import { StorePage } from './pages/StorePage';
import { GameDetailPage } from './pages/GameDetailPage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { SupportChatPage } from './pages/SupportChatPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPanel } from './pages/AdminPanel';

const AppContent: React.FC = () => {
  const { activePage, currentAdmin, navigateTo } = useApp();

  // Scroll to top whenever activePage changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

  // Page Routing Switch
  const renderCurrentPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage />;
      case 'store':
        return <StorePage />;
      case 'game-detail':
        return <GameDetailPage />;
      case 'my-orders':
        return <MyOrdersPage />;
      case 'privacy-policy':
        return <PrivacyPolicyPage />;
      case 'support-chat':
        return <SupportChatPage />;
      case 'login':
        return <LoginPage />;
      case 'signup':
        return <SignupPage />;
      case 'profile':
        return <ProfilePage />;
      case 'admin-login':
        return <AdminLoginPage />;
      case 'admin-dashboard':
        // Guard admin route: if not authenticated as admin, prompt admin login
        if (!currentAdmin) {
          return <AdminLoginPage />;
        }
        return <AdminPanel />;
      default:
        return <HomePage />;
    }
  };

  const isAdminDashboard = activePage === 'admin-dashboard';

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-slate-300 flex flex-col font-['Plus_Jakarta_Sans'] selection:bg-cyan-500 selection:text-slate-950">
      {/* Top Global Navigation Bar */}
      <Navbar />

      {/* Main Page Body with responsive bottom padding to clear mobile navigation */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 sm:pb-12">
        {renderCurrentPage()}
      </main>

      {/* Footer (hidden on admin dashboard for maximum work area) */}
      {!isAdminDashboard && <Footer />}

      {/* Floating 24/7 Support Chat Widget */}
      {!isAdminDashboard && <SupportChatWidget />}

      {/* Mobile Bottom Navigation Bar (Phone Only) */}
      <MobileBottomNav />

      {/* Global Notifications & Toasts */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
