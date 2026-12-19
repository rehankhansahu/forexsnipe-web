import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Calculator,
  CalendarDays,
  LineChart,
  Moon,
  Newspaper,
  RefreshCw,
  Smile,
  Sun,
  Users,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { useNotifications } from '../context/NotificationContext';
import { LiveDot } from './CommonWidgets';

export const NAV_TABS = [
  { to: '/lot-calculator', label: 'Lot Calc', title: 'Lot Calculator', icon: Calculator },
  { to: '/cot', label: 'COT', title: 'COT Report', icon: Users },
  { to: '/calendar', label: 'Calendar', title: 'Economic Calendar', icon: CalendarDays },
  { to: '/news', label: 'News', title: 'Market News', icon: Newspaper },
  { to: '/seasonal', label: 'Seasonal', title: 'Seasonal Analysis', icon: LineChart },
  { to: '/open-interest', label: 'Open Int.', title: 'Open Interest', icon: BarChart3 },
  { to: '/sentiment', label: 'Sentiment', title: 'Market Sentiment', icon: Smile },
];

export function HomeShell() {
  const { isDark, toggleTheme } = useTheme();
  const { isLoading, refresh, lastUpdated } = useData();
  const { requestBrowserPermission, pushAlert } = useNotifications();
  const location = useLocation();
  const active = NAV_TABS.find((t) => location.pathname.startsWith(t.to));

  const handleAlertsClick = async () => {
    const perm = await requestBrowserPermission();
    pushAlert(
      'Alerts Ready',
      perm === 'granted'
        ? 'Browser & in-app alerts enabled for CPI, NFP, and FOMC updates.'
        : 'In-app alerts are active while ForexSnipe is open.'
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F0F4FF] text-[#0F172A] dark:bg-[#0A0F1E] dark:text-[#E2E8F0]">
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#D1D9F0] bg-white/95 px-4 backdrop-blur dark:border-[#1E2D4A] dark:bg-[#0A0F1E]/95 md:px-6">
        <div className="flex items-center gap-2.5">
          <div className="font-orbitron text-lg font-black tracking-wide">
            <span className="text-[#0F172A] dark:text-white">Forex</span>
            <span className="text-[#00E676] drop-shadow-[0_0_10px_rgba(0,230,118,0.45)]">Snipe</span>
          </div>
          <span className="hidden text-xs text-[#64748B] sm:inline">
            — {active?.title ?? 'Dashboard'}
          </span>
          {isLoading ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#00E676]" />
          ) : (
            <LiveDot />
          )}
        </div>

        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="hidden text-[10px] font-mono text-[#64748B] lg:inline">
              Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button
            onClick={handleAlertsClick}
            className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#EEF2FF] hover:text-[#00E676] dark:hover:bg-[#1A2235]"
            title="Enable alerts"
            aria-label="Enable alerts"
          >
            <Bell className="h-4 w-4" />
          </button>
          <button
            onClick={() => refresh()}
            disabled={isLoading}
            className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#EEF2FF] hover:text-[#00E676] disabled:opacity-50 dark:hover:bg-[#1A2235]"
            title="Refresh market data"
            aria-label="Refresh market data"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={toggleTheme}
            className="flex h-7 w-14 items-center rounded-full border border-[#00E676]/40 bg-[#DDF5E8] p-0.5 transition-colors dark:bg-[#00E676]/15"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full bg-[#00E676] text-white shadow-[0_0_8px_rgba(0,230,118,0.45)] transition-transform duration-300 ${
                isDark ? 'translate-x-7' : 'translate-x-0'
              }`}
            >
              {isDark ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
            </span>
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-56 shrink-0 border-r border-[#D1D9F0] bg-white p-3 dark:border-[#1E2D4A] dark:bg-[#111827] md:flex md:flex-col md:gap-1">
          {NAV_TABS.map(({ to, label, title, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border border-[#00E676]/30 bg-[#00E676]/10 font-bold text-[#00AA55] dark:text-[#00E676]'
                    : 'text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#0F172A] dark:hover:bg-[#1A2235] dark:hover:text-[#E2E8F0]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{title}</span>
              <span className="sr-only">{label}</span>
            </NavLink>
          ))}
        </aside>

        {/* Main Content Area */}
        <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-hidden px-4 pb-24 pt-4 md:px-6 md:pb-8 md:pt-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#D1D9F0] bg-white/95 backdrop-blur dark:border-[#1E2D4A] dark:bg-[#111827]/95 md:hidden">
        <div className="flex h-16 overflow-x-auto scrollbar-none">
          {NAV_TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-w-[74px] flex-1 flex-col items-center justify-center gap-1 border-b-2 px-1 text-[10px] transition-colors ${
                  isActive
                    ? 'border-[#00E676] font-bold text-[#00AA55] dark:text-[#00E676]'
                    : 'border-transparent text-[#64748B]'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
