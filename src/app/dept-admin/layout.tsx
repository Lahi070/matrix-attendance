'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  UploadCloud,
  LogOut,
  Lock,
  Eye,
  EyeOff,
  LayoutGrid,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import Footer from '@/components/Footer';

const DEPT_ADMIN_PASSWORD = 'dept123#';
const SESSION_KEY = 'dept_admin_auth';

export default function DeptAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isAuthed, setIsAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored === 'true') setIsAuthed(true);
    setChecking(false);
  }, []);

  const handleLogin = () => {
    if (password === DEPT_ADMIN_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, 'true');
      setIsAuthed(true);
      setError('');
    } else {
      setError('Incorrect password. Please try again.');
      setPassword('');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthed(false);
  };

  const nav = [
    { name: 'Dashboard', path: '/dept-admin', icon: LayoutDashboard },
    { name: 'Upload Cadre', path: '/dept-admin/upload', icon: UploadCloud },
    { name: 'Members', path: '/dept-admin/members', icon: Users },
  ];

  if (checking) return null;

  if (!isAuthed) {
    return (
      <div className="flex h-screen bg-[#070b14] font-sans items-center justify-center">
        <div className="w-full max-w-sm mx-4">
          <div className="bg-[#0a101d] border border-slate-800/60 rounded-2xl p-8 shadow-2xl">
            <div className="flex justify-center mb-6">
              <div className="bg-gradient-to-br from-indigo-400 to-purple-600 p-4 rounded-2xl shadow-lg shadow-indigo-500/20">
                <Lock className="w-8 h-8 text-white" />
              </div>
            </div>

            <h1 className="text-2xl font-bold text-white text-center mb-1">Plant Dept Admin</h1>
            <p className="text-slate-400 text-xs text-center mb-6">
              Knitting • RMW • FG • Quality (Separate from Sewing Admin)
            </p>

            <div className="space-y-4">
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                  placeholder="Password"
                  className="w-full bg-[#111827] border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-indigo-500 transition-colors pr-10 text-sm"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {error && <p className="text-red-400 text-xs text-center">{error}</p>}

              <button
                onClick={handleLogin}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg"
              >
                Enter Plant Dept Admin
              </button>

              <Link
                href="/"
                className="block text-center text-slate-500 hover:text-slate-300 text-xs transition-colors mt-2"
              >
                &larr; Back to Departments
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#070b14] text-slate-200 font-sans">
      <aside className="w-64 bg-[#0a101d] border-r border-slate-800/80 flex flex-col justify-between p-5 shrink-0">
        <div>
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-slate-800">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600">
              <LayoutGrid className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-black text-white text-sm tracking-wide">PLANT DEPT ADMIN</h2>
              <p className="text-[10px] text-indigo-400 uppercase tracking-widest">
                Knit • RMW • FG • QA
              </p>
            </div>
          </div>

          <nav className="space-y-2">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-6 border-t border-slate-800">
          <Link
            href="/"
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800/50"
          >
            &larr; Departments Home
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-6 sm:p-10">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
