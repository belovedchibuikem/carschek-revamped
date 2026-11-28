'use client';
import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { hydrateReferenceCache } from '@/lib/reference/referenceCache';
import { setAppointmentLookupCars } from '@/lib/appointments/lookup';
import { carsApi } from '@/lib/api/services';

interface AppLayoutProps {
  children: React.ReactNode;
  currentPath?: string;
}

export default function AppLayout({ children, currentPath = '' }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Warm Brand → Model → Year cascade from API (or mock facades)
  useEffect(() => {
    void hydrateReferenceCache();
    void carsApi
      .list()
      .then(cars => setAppointmentLookupCars(cars.map(c => ({ id: c.id, vin: c.vin, plate: c.plate }))))
      .catch(() => undefined);
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [currentPath]);

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (mobileSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileSidebarOpen]);

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* Mobile overlay backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar — desktop: static, mobile: drawer */}
      <div
        className={`
          fixed md:static inset-y-0 left-0 z-50 md:z-auto h-full
          transform transition-transform duration-300 ease-in-out
          ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(c => !c)}
          currentPath={currentPath}
          onMobileClose={() => setMobileSidebarOpen(false)}
        />
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col transition-all duration-300">
        <Topbar
          onMenuToggle={() => setMobileSidebarOpen(o => !o)}
          mobileSidebarOpen={mobileSidebarOpen}
        />
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 xl:px-8 2xl:px-10">
          <div className="max-w-screen-2xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}