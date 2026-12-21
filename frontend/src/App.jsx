import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { SidebarProvider, useSidebar } from './context/SidebarContext';
import Sidebar from './components/Sidebar';
import HeaderBar from './components/HeaderBar';
import DashboardPage from './pages/DashboardPage';
import ClaimsPage from './pages/ClaimsPage';
import ClaimDetailPage from './pages/ClaimDetailPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ModelPage from './pages/ModelPage';

function AppLayout() {
  const { collapsed, mobileOpen, closeMobile } = useSidebar();

  return (
    <div className="app-layout">
      {/* Mobile overlay backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          style={{ display: 'block' }}
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar wrapper — flex child, NOT fixed overlay */}
      <div
        className={`sidebar-wrapper${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}
        aria-label="Navigation sidebar"
      >
        <Sidebar />
      </div>

      {/* Main content — automatically takes remaining width */}
      <div className="main-wrapper">
        <HeaderBar />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/"            element={<DashboardPage />} />
            <Route path="/claims"      element={<ClaimsPage />} />
            <Route path="/claims/:id"  element={<ClaimDetailPage />} />
            <Route path="/analytics"   element={<AnalyticsPage />} />
            <Route path="/model"       element={<ModelPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SidebarProvider>
        <AppLayout />
      </SidebarProvider>
    </BrowserRouter>
  );
}
