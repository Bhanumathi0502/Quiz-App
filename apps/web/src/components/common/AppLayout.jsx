import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Swords,
  RotateCcw,
  RefreshCw,
  Network,
  BarChart3,
  Award,
  Database,
  PlusCircle,
  CheckSquare,
  Users,
  LogOut,
  Menu,
  X,
  Globe,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import BrandLogo from './BrandLogo';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: t('dashboard'), icon: LayoutDashboard, roles: ['student', 'teacher', 'admin'] },
    { to: '/quizzes', label: t('quizzes'), icon: ClipboardList, roles: ['student', 'teacher', 'admin'] },
    { to: '/live', label: t('liveBattle'), icon: Swords, roles: ['student', 'teacher', 'admin'] },
    { to: '/retention', label: t('retention'), icon: RotateCcw, roles: ['student'] },
    { to: '/reverse-quiz', label: t('reverseQuiz'), icon: RefreshCw, roles: ['student', 'teacher', 'admin'] },
    { to: '/knowledge-map', label: t('knowledgeMap'), icon: Network, roles: ['student', 'teacher', 'admin'] },
    { to: '/analytics', label: t('analytics'), icon: BarChart3, roles: ['student'] },
    { to: '/passport', label: t('passport'), icon: Award, roles: ['student'] },
    { to: '/teacher/questions', label: t('questionBank'), icon: Database, roles: ['teacher', 'admin'] },
    { to: '/teacher/quiz-builder', label: t('quizBuilder'), icon: PlusCircle, roles: ['teacher', 'admin'] },
    { to: '/teacher/grading', label: t('gradingQueue'), icon: CheckSquare, roles: ['teacher', 'admin'] },
    { to: '/admin/users', label: t('adminUsers'), icon: Users, roles: ['admin'] },
  ].filter((item) => item.roles.includes(user?.role));

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F6F8FC] text-slate-900">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Premium Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 bg-slate-950 text-slate-200 flex flex-col transition-transform duration-200 border-r border-slate-800/80 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-18 px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <BrandLogo size="sm" light />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-brand-600 text-white shadow-md shadow-indigo-950/40 font-semibold'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 bg-slate-900/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white truncate">{user?.name}</div>
              <div className="text-[11px] text-slate-400 capitalize">{user?.role}</div>
            </div>
            {user?.role === 'student' && (
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                {user?.xp || 0} XP
              </span>
            )}
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 hover:border-rose-500/30 transition"
          >
            <LogOut className="w-4 h-4" />
            {t('logout')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Sparkles className="w-4 h-4 text-brand-600" />
            <span>Smart Adaptive Quiz & Learning Assessment System</span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200/80 rounded-xl px-3 py-1.5">
              <Globe className="w-4 h-4 text-brand-600" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
