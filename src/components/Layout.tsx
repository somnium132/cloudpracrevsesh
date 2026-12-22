import { useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  Flame,
  LayoutDashboard,
  Layers,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Timer,
  Zap,
} from 'lucide-react';
import { getDueCards } from '../engine/sm2';
import { useStudy } from '../store/useStudyStore';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { state, allCards, updatePreferences } = useStudy();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const dueCount = useMemo(
    () => getDueCards(allCards, state.flashcards).length,
    [allCards, state.flashcards],
  );

  const navItems: NavItem[] = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/session', label: 'Daily session', icon: Zap },
    { to: '/flashcards', label: 'Flashcards', icon: Layers, badge: dueCount || undefined },
    { to: '/learn', label: 'Study library', icon: BookOpen },
    { to: '/exams', label: 'Practice exams', icon: ClipboardCheck },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/speed-match', label: 'Speed match', icon: Timer },
    { to: '/cram', label: 'Cheat sheet', icon: FileText },
  ];

  // Hide chrome slightly less aggressively — keep focus during active session via clean header spacing
  const isExamFocus = location.search.includes('active=1');

  const toggleTheme = () => {
    updatePreferences({ theme: state.preferences.theme === 'dark' ? 'light' : 'dark' });
  };

  if (isExamFocus) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
      {/* Desktop sidebar */}
      <aside
        className={`print:hidden hidden md:flex flex-col border-r shrink-0 transition-[width] duration-200 sticky top-0 h-screen ${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        }`}
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center justify-between px-4 h-16 border-b border-line">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 tracking-tight"
                style={{
                  background: 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 100%)',
                  color: 'var(--accent-fg)',
                  boxShadow: '0 6px 16px -6px rgba(245, 158, 11, 0.5)',
                }}
              >
                CP
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[13px] tracking-tight text-primary leading-tight truncate">
                  OneNightCloudPrep
                </div>
                <div className="text-[11px] text-muted font-mono-num">AWS CLF-C02</div>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-muted hover:text-primary transition-colors mx-auto md:mx-0"
            style={{ backgroundColor: 'transparent' }}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  collapsed ? 'justify-center px-2' : ''
                } ${isActive ? 'text-primary' : 'text-secondary hover:text-primary'}`
              }
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--accent-bright)' : undefined,
              })}
              title={collapsed ? label : undefined}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span className="truncate flex-1">{label}</span>}
              {!collapsed && badge !== undefined && (
                <span
                  className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 rounded-md"
                  style={{ backgroundColor: 'var(--surface-raised)', color: 'var(--text-secondary)' }}
                >
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-2.5 border-t border-line space-y-1">
          {!collapsed && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg mb-1"
              style={{ backgroundColor: 'var(--surface-raised)' }}
            >
              <Flame className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <div className="text-xs text-secondary flex-1">Streak</div>
              <div className="font-mono-num text-xs font-semibold text-primary">
                {state.streakDays} {state.streakDays === 1 ? 'day' : 'days'}
              </div>
            </div>
          )}

          <button
            onClick={toggleTheme}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-secondary hover:text-primary transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title={state.preferences.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {state.preferences.theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px] shrink-0" />
            ) : (
              <Moon className="w-[18px] h-[18px] shrink-0" />
            )}
            {!collapsed && (
              <span>{state.preferences.theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
            )}
          </button>

          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                collapsed ? 'justify-center px-2' : ''
              } ${isActive ? 'text-primary' : 'text-secondary hover:text-primary'}`
            }
            style={({ isActive }) => ({
              backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
              color: isActive ? 'var(--accent-bright)' : undefined,
            })}
            title={collapsed ? 'Settings' : undefined}
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>Settings</span>}
          </NavLink>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
        {/* Compact mobile header */}
        <header
          className="print:hidden md:hidden sticky top-0 z-20 flex items-center justify-between h-14 px-4 border-b border-line backdrop-blur-xl"
          style={{ backgroundColor: 'color-mix(in srgb, var(--surface) 82%, transparent)' }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px]"
              style={{
                background: 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 100%)',
                color: 'var(--accent-fg)',
              }}
            >
              CP
            </div>
            <span className="font-bold text-sm text-primary tracking-tight">OneNightCloudPrep</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs font-mono-num text-primary px-2 py-1 rounded-md surface-raised">
              <Flame className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              {state.streakDays}d
            </div>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-secondary hover:text-primary"
            >
              {state.preferences.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        className="print:hidden md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line grid grid-cols-5 h-16 px-1 backdrop-blur-xl"
        style={{ backgroundColor: 'color-mix(in srgb, var(--surface) 86%, transparent)' }}
      >
        {[
          { to: '/', label: 'Home', icon: LayoutDashboard },
          { to: '/session', label: 'Session', icon: Zap },
          { to: '/flashcards', label: 'Cards', icon: Layers },
          { to: '/exams', label: 'Exams', icon: ClipboardCheck },
          { to: '/analytics', label: 'Stats', icon: BarChart3 },
        ].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium"
            style={({ isActive }) => ({
              color: isActive ? 'var(--accent-bright)' : 'var(--text-muted)',
            })}
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
