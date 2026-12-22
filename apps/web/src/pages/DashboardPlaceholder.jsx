import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardPlaceholder() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-brand-600" />
            <span className="font-bold text-slate-900 text-base sm:text-lg">
              QuizMaster Intelligence
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 font-medium capitalize">
              {user?.role}
            </span>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-rose-600"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h1 className="text-xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as <span className="font-medium">{user?.email}</span> ({user?.role}).
          </p>
        </div>
      </main>
    </div>
  );
}
