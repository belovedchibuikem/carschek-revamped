'use client';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isAppointmentUnconfirmed } from '@/lib/appointments/logic';
import { appointmentsApi, ordersApi, reportsApi } from '@/lib/api/services';
import { getCarschekRole } from '@/lib/auth/session';
import { roleMeta } from '@/lib/staff/roles';
import {
  LayoutDashboard, ClipboardList, Users, FileText, Car, Gavel, UserCircle,
  MessageSquare, Tag, ShoppingBag, Handshake, DollarSign, Bell, Settings,
  ChevronLeft, ChevronRight, ChevronDown, X, Database, Calendar, BarChart2,
  Activity, Shield, Layers, BookOpen, Smartphone, ArrowRightLeft, FileEdit, TrendingUp, Briefcase, BadgeDollarSign,
  AlertTriangle, Brain, Cpu, ArrowLeft, Search, Home, ListChecks, Store, Landmark, Library,
} from 'lucide-react';

type NavSubItem = { label: string; path: string; unconfirmedBadge?: boolean };

type NavItem = {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  path: string;
  badge: string | null;
  subItems?: NavSubItem[];
};

type NavGroup = {
  label: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    description: 'Dashboards and live operations',
    icon: Home,
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', badge: null },
      { icon: Briefcase, label: 'Ops Dashboard', path: '/admin-dashboard', badge: null },
    ],
  },
  {
    label: 'Operations',
    description: 'Orders, inspectors, and appointments',
    icon: ListChecks,
    items: [
      { icon: ClipboardList, label: 'Inspection Orders', path: '/orders', badge: null },
      { icon: Smartphone, label: 'Inspector App', path: '/inspector-app', badge: null },
      { icon: Users, label: 'Inspectors', path: '/inspectors', badge: null },
      { icon: FileText, label: 'Reports', path: '/reports', badge: null },
      {
        icon: Calendar,
        label: 'Appointments',
        path: '/appointments',
        badge: null,
        subItems: [
          { label: 'All appointments', path: '/appointments' },
          { label: 'Confirmed', path: '/appointments/confirmed' },
          { label: 'Unconfirmed', path: '/appointments/unconfirmed', unconfirmedBadge: true },
          { label: 'Inspected', path: '/appointments/inspected' },
        ],
      },
    ],
  },
  {
    label: 'Cars',
    description: 'Inventory, auctions, valuation, and outcomes',
    icon: Car,
    items: [
      { icon: Car, label: 'Cars', path: '/cars', badge: null },
      { icon: Gavel, label: 'Auctions', path: '/auctions', badge: null },
      { icon: BadgeDollarSign, label: 'Vehicle Valuation', path: '/vehicle-valuation', badge: null },
      { icon: AlertTriangle, label: 'Vehicle Outcomes', path: '/vehicle-outcomes', badge: null },
      { icon: Brain, label: 'AI Training', path: '/ai-training', badge: null },
    ],
  },
  {
    label: 'Customers',
    description: 'Customers, CRM, and offers',
    icon: Users,
    items: [
      { icon: UserCircle, label: 'Customers', path: '/customers', badge: null },
      { icon: MessageSquare, label: 'CRM', path: '/crm', badge: null },
      { icon: Tag, label: 'Offers', path: '/offers', badge: null },
    ],
  },
  {
    label: 'Marketplace',
    description: 'Listings and active deals',
    icon: Store,
    items: [
      { icon: ShoppingBag, label: 'Listings', path: '/listings', badge: null },
      { icon: Handshake, label: 'Deals', path: '/deals', badge: '3' },
    ],
  },
  {
    label: 'Finance',
    description: 'Payments and scanner data',
    icon: Landmark,
    items: [
      { icon: DollarSign, label: 'Finance', path: '/finance', badge: null },
      { icon: Cpu, label: 'Scanner Ingest', path: '/scanner-ingest', badge: null },
    ],
  },
  {
    label: 'Reference Data',
    description: 'Brands, models, and model years',
    icon: Library,
    items: [
      { icon: Layers, label: 'Brands', path: '/reference/brands', badge: null },
      { icon: BookOpen, label: 'Car Models', path: '/reference/models', badge: null },
      { icon: Database, label: 'Car Years', path: '/reference/years', badge: null },
    ],
  },
  {
    label: 'System',
    description: 'Access, activity, and settings',
    icon: Settings,
    items: [
      { icon: Bell, label: 'Notifications', path: '/notifications', badge: '8' },
      { icon: Activity, label: 'Activity Log', path: '/activity', badge: null },
      { icon: Shield, label: 'Users', path: '/users', badge: null },
      { icon: BarChart2, label: 'Analytics', path: '/analytics', badge: null },
      { icon: TrendingUp, label: 'Investor', path: '/investor-dashboard', badge: null },
      { icon: FileEdit, label: 'Drafts', path: '/drafts', badge: null },
      { icon: ArrowRightLeft, label: 'Data Migration', path: '/settings/migration', badge: null },
      { icon: Settings, label: 'Settings', path: '/settings', badge: null },
    ],
  },
];

function formatCount(n: number): string {
  return n > 99 ? '99+' : String(n);
}

function isItemActive(path: string, currentPath: string): boolean {
  if (!currentPath) return false;
  if (path === '/dashboard') return currentPath === '/dashboard' || currentPath === '/';
  if (path === '/admin-dashboard') return currentPath.startsWith('/admin-dashboard');
  if (path === '/settings') return currentPath === '/settings' || currentPath === '/settings/';
  if (path === '/settings/migration') return currentPath.startsWith('/settings/migration');
  if (path === '/drafts') return currentPath.startsWith('/drafts');
  if (path === '/investor-dashboard') return currentPath.startsWith('/investor-dashboard');
  return currentPath === path || currentPath.startsWith(`${path}/`);
}

function subIsActive(subPath: string, currentPath: string): boolean {
  if (currentPath === subPath) return true;
  if (subPath === '/appointments') return false;
  return currentPath.startsWith(`${subPath}/`);
}

function groupContainsPath(group: NavGroup, currentPath: string): boolean {
  return group.items.some(item => {
    if (isItemActive(item.path, currentPath)) return true;
    return item.subItems?.some(sub => subIsActive(sub.path, currentPath)) ?? false;
  });
}

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  currentPath: string;
  onMobileClose?: () => void;
}

export default function Sidebar({ collapsed, onToggle, currentPath, onMobileClose }: SidebarProps) {
  const router = useRouter();
  const [unconfirmedApt, setUnconfirmedApt] = useState<number | null>(null);
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [reportCount, setReportCount] = useState<number | null>(null);
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});
  const [browsingGroup, setBrowsingGroup] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [roleLabel, setRoleLabel] = useState('Super Admin');

  useEffect(() => {
    const role = getCarschekRole();
    if (role) setRoleLabel(roleMeta(role).label);
  }, []);

  useEffect(() => {
    let cancelled = false;
    appointmentsApi
      .list()
      .then(appointments => {
        if (cancelled) return;
        setUnconfirmedApt(appointments.filter(isAppointmentUnconfirmed).length);
      })
      .catch(() => {});
    ordersApi
      .list()
      .then(orders => {
        if (cancelled) return;
        const open = orders.filter(order => order.status !== 'Closed').length;
        setOrderCount(open);
      })
      .catch(() => {});
    reportsApi
      .list()
      .then(reports => {
        if (cancelled) return;
        const waiting = reports.filter(report => report.status === 'QA Review').length;
        setReportCount(waiting);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setBrowsingGroup(null);
    setQuery('');
    NAV_GROUPS.forEach(group => {
      group.items.forEach(item => {
        if (item.subItems?.some(sub => subIsActive(sub.path, currentPath))) {
          setExpandedBranches(prev => ({ ...prev, [item.path]: true }));
        }
      });
    });
  }, [currentPath]);

  const routeGroup = NAV_GROUPS.find(group => groupContainsPath(group, currentPath)) ?? NAV_GROUPS[0];
  const selectedGroup = NAV_GROUPS.find(group => group.label === browsingGroup) ?? routeGroup;
  const trimmed = query.trim().toLowerCase();

  const itemCount = (item: NavItem): number | null => {
    if (item.path === '/orders') return orderCount;
    if (item.path === '/reports') return reportCount;
    if (item.path === '/appointments' && unconfirmedApt != null && unconfirmedApt > 0) return unconfirmedApt;
    if (item.badge != null) {
      const n = Number(item.badge);
      return Number.isFinite(n) ? n : null;
    }
    return null;
  };

  const subCount = (sub: NavSubItem): number | null => {
    if (sub.unconfirmedBadge && unconfirmedApt != null && unconfirmedApt > 0) return unconfirmedApt;
    return null;
  };

  const groupAttention = (group: NavGroup): number => {
    return group.items.reduce((sum, item) => {
      const own = itemCount(item);
      const nested = item.subItems?.reduce((inner, sub) => inner + (subCount(sub) ?? 0), 0) ?? 0;
      const parentAlreadyCountsNested = item.path === '/appointments';
      return sum + (own ?? 0) + (parentAlreadyCountsNested ? 0 : nested);
    }, 0);
  };

  const visibleGroups = useMemo(() => {
    if (!trimmed) return [selectedGroup];
    return NAV_GROUPS.map(group => {
      const groupHit = group.label.toLowerCase().includes(trimmed) || group.description.toLowerCase().includes(trimmed);
      const items = group.items.flatMap(item => {
        const itemHit = item.label.toLowerCase().includes(trimmed);
        const matchingSubs = item.subItems?.filter(sub => sub.label.toLowerCase().includes(trimmed)) ?? [];
        if (groupHit || itemHit) return [item];
        if (matchingSubs.length > 0) return [{ ...item, subItems: matchingSubs }];
        return [];
      });
      return { ...group, items };
    }).filter(group => group.items.length > 0);
  }, [trimmed, selectedGroup]);

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push('/dashboard');
  };

  const selectGroup = (label: string) => {
    setBrowsingGroup(label);
    setQuery('');
    if (collapsed) onToggle();
  };

  return (
    <aside className="flex h-full bg-white dark:bg-slate-950">
      <div className="flex w-[96px] flex-shrink-0 flex-col border-r border-[#E5E7EB] bg-[#F4F6F8] dark:border-slate-700 dark:bg-slate-900">
        <nav className="flex flex-1 flex-col items-center gap-1 overflow-y-auto px-1.5 py-3 scrollbar-hide" aria-label="Menu groups">
          {NAV_GROUPS.map(group => {
            const Icon = group.icon;
            const selected = group.label === selectedGroup.label;
            const attention = groupAttention(group);
            return (
              <React.Fragment key={group.label}>
                {group.label === 'System' && (
                  <span className="my-1 h-px w-8 bg-[#E5E7EB] dark:bg-slate-700" aria-hidden />
                )}
                <button
                  type="button"
                  onClick={() => selectGroup(group.label)}
                  title={group.label}
                  aria-label={attention > 0 ? `${group.label}, ${formatCount(attention)} need attention` : group.label}
                  aria-pressed={selected}
                  className={`flex w-full flex-col items-center gap-1 rounded-2xl px-1 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5722]/40 ${
                    selected
                      ? 'text-[#ff5722]'
                      : 'text-[#6B7280] hover:bg-white hover:text-[#1F2937] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <span
                    className={`relative flex h-10 w-10 items-center justify-center rounded-2xl ${
                      selected ? 'bg-[#ff5722] text-white shadow-sm' : ''
                    }`}
                  >
                    <Icon size={18} />
                    {attention > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#C0392B] ring-2 ring-[#F4F6F8] dark:ring-slate-900" />
                    )}
                  </span>
                  <span className={`text-center text-[10px] font-semibold leading-tight ${selected ? 'text-[#ff5722]' : ''}`}>
                    {group.label}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="hidden md:flex flex-shrink-0 justify-center border-t border-[#E5E7EB] p-3 dark:border-slate-700">
          <button
            type="button"
            onClick={onToggle}
            className="hidden h-11 w-11 items-center justify-center rounded-2xl text-[#6B7280] transition-colors hover:bg-white hover:text-[#ff5722] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5722]/40 md:flex dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-[#ff8a65]"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
      </div>

      <div
        className={`overflow-hidden transition-[width] duration-300 ease-in-out ${
          collapsed ? 'w-[268px] md:w-0' : 'w-[268px]'
        }`}
      >
        <div className="flex h-full w-[268px] min-w-[268px] flex-col border-r border-[#E5E7EB] bg-white dark:border-slate-700 dark:bg-slate-950">
          <div className="flex-shrink-0 px-4 pb-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm text-[#6B7280] transition-colors hover:text-[#ff5722] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5722]/40 dark:hover:text-[#ff8a65]"
              >
                <ArrowLeft size={15} />
                Go back
              </button>
              {onMobileClose && (
                <button
                  type="button"
                  onClick={onMobileClose}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F4F6F8] md:hidden dark:hover:bg-slate-800"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <div className="mt-4 flex items-start justify-between gap-2">
              <h2 className="text-[1.35rem] font-semibold leading-tight tracking-tight text-[#1C1917] dark:text-slate-100">
                {trimmed ? 'All menus' : selectedGroup.label}
              </h2>
              <span className="mt-1 shrink-0 rounded-full border border-[#ff5722]/30 bg-[#ff5722]/10 px-2 py-0.5 text-[10px] font-semibold leading-none text-[#e64a19] dark:border-[#ff8a65]/40 dark:bg-[#ff5722]/15 dark:text-[#ff8a65]">
                {roleLabel}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[#6B7280] dark:text-slate-400">
              {trimmed ? 'Matches across every menu group' : selectedGroup.description}
            </p>

            <label className="relative mt-4 block">
              <span className="sr-only">Search all menus</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search all menus"
                autoComplete="off"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#9CA3AF] focus:border-[#ff5722] focus:ring-2 focus:ring-[#ff5722]/25 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 pb-4 scrollbar-hide" aria-label="Section menu">
            {visibleGroups.length === 0 && (
              <p className="px-3 py-8 text-center text-sm text-[#6B7280]">No menus match “{query.trim()}”.</p>
            )}
            {visibleGroups.map(group => (
              <div key={group.label} className={trimmed ? 'mb-4' : ''}>
                {trimmed && (
                  <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                    {group.label}
                  </p>
                )}
                {group.items.map(item => {
                  const count = itemCount(item);
                  const badgeLabel = count != null && count > 0 ? formatCount(count) : null;
                  const childHit = item.subItems?.some(sub => subIsActive(sub.path, currentPath)) ?? false;
                  const explicit = expandedBranches[item.path];
                  const branchOpen = Boolean(trimmed) || (explicit !== undefined ? explicit : childHit);
                  const parentActive = childHit ? !branchOpen : isItemActive(item.path, currentPath);

                  if (item.subItems?.length) {
                    return (
                      <div key={item.path} className="mb-0.5">
                        <div className={`flex items-stretch overflow-hidden rounded-xl ${parentActive ? 'bg-[#ff5722]/10 dark:bg-[#ff5722]/15' : ''}`}>
                          <Link
                            href={item.path}
                            onClick={onMobileClose}
                            className={`flex min-h-[42px] flex-1 items-center gap-3 rounded-xl py-2 pl-3 pr-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5722]/40 ${
                              parentActive
                                ? 'font-medium text-[#ff5722] dark:text-[#ff8a65]'
                                : 'text-[#4B5563] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                            aria-current={parentActive ? 'page' : undefined}
                          >
                            <item.icon size={18} className="flex-shrink-0" />
                            <span className="flex-1 truncate">{item.label}</span>
                            {badgeLabel && (
                              <span className="rounded-full bg-[#C0392B] px-1.5 py-0.5 text-center text-[10px] font-bold text-white min-w-[18px]">
                                {badgeLabel}
                              </span>
                            )}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setExpandedBranches(prev => ({ ...prev, [item.path]: !branchOpen }))}
                            aria-expanded={branchOpen}
                            aria-label={branchOpen ? `Collapse ${item.label}` : `Expand ${item.label}`}
                            className="flex w-9 flex-shrink-0 items-center justify-center text-[#6B7280] hover:text-[#1F2937] dark:hover:text-slate-100"
                          >
                            <ChevronDown size={16} className={`transition-transform duration-200 ${branchOpen ? '' : '-rotate-90'}`} />
                          </button>
                        </div>
                        {branchOpen && (
                          <div className="mt-0.5 space-y-0.5">
                            {item.subItems.map(sub => {
                              const subActive = subIsActive(sub.path, currentPath);
                              const nested = subCount(sub);
                              const nestedLabel = nested != null && nested > 0 ? formatCount(nested) : null;
                              return (
                                <Link
                                  key={sub.path}
                                  href={sub.path}
                                  onClick={onMobileClose}
                                  aria-current={subActive ? 'page' : undefined}
                                  className={`flex min-h-[38px] items-center gap-3 rounded-xl py-1.5 pl-11 pr-3 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5722]/40 ${
                                    subActive
                                      ? 'bg-[#ff5722]/10 font-medium text-[#ff5722] dark:bg-[#ff5722]/15 dark:text-[#ff8a65]'
                                      : 'text-[#4B5563] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${subActive ? 'bg-[#ff5722] dark:bg-[#ff8a65]' : 'bg-[#9CA3AF]'}`} />
                                  <span className="flex-1 truncate">{sub.label}</span>
                                  {nestedLabel && (
                                    <span className="rounded-full bg-[#C0392B] px-1.5 py-0.5 text-center text-[10px] font-bold text-white min-w-[18px]">
                                      {nestedLabel}
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  const active = isItemActive(item.path, currentPath);
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      onClick={onMobileClose}
                      aria-current={active ? 'page' : undefined}
                      className={`mb-0.5 flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5722]/40 ${
                        active
                          ? 'bg-[#ff5722]/10 font-medium text-[#ff5722] dark:bg-[#ff5722]/15 dark:text-[#ff8a65]'
                          : 'text-[#4B5563] hover:bg-[#F4F6F8] dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <item.icon size={18} className="flex-shrink-0" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badgeLabel && (
                        <span className="rounded-full bg-[#C0392B] px-1.5 py-0.5 text-center text-[10px] font-bold text-white min-w-[18px]">
                          {badgeLabel}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>
      </div>
    </aside>
  );
}
