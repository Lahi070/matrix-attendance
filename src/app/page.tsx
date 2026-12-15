/* eslint-disable */
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ChevronRight,
  LayoutGrid,
  Users,
  CheckCircle2,
  Activity,
  Settings,
} from 'lucide-react';
import Footer from '@/components/Footer';
import OverallStatusButton from '@/components/OverallStatusButton';
import DailyStatusButton from '@/components/DailyStatusButton';
import { resolveModules } from '@/lib/modules';

export const revalidate = 0;

export default async function DepartmentSelectPage() {
  const today = new Date().toISOString().split('T')[0];

  // Fetch Sewing counts (read-only, untouched)
  const { data: rawModules } = await supabase.from('modules').select('id, name, is_active');
  const activeSewingModuleIds = new Set(
    resolveModules(rawModules || [])
      .filter(m => {
        const n = m.name?.toLowerCase() || '';
        return m.is_active && !n.includes('laying') && !n.includes('needle');
      })
      .map(m => m.id)
  );

  const { data: sewingMembers } = await supabase.from('team_members').select('module_id, role');
  const excludedRoles = ['DGM', 'AM', 'Executive', 'Senior Executive'];
  const sewingCadre = (sewingMembers || []).filter(
    m => m.module_id && activeSewingModuleIds.has(m.module_id) && !excludedRoles.includes(m.role || '')
  ).length;

  const { data: sewingAttToday } = await supabase.from('attendance').select('id').eq('date', today);
  const sewingMarked = sewingAttToday?.length || 0;

  // Fetch New Departments counts (from isolated dept_members & dept_attendance)
  const { data: deptMembers } = await supabase.from('dept_members').select('department');
  const { data: deptAttToday } = await supabase
    .from('dept_attendance')
    .select('unit_id, dept_units(department)')
    .eq('date', today);

  const deptCadre: Record<string, number> = {};
  (deptMembers || []).forEach((m: any) => {
    const key =
      m.department === 'sewing_quality' || m.department === 'knitting_quality'
        ? 'quality'
        : m.department;
    deptCadre[key] = (deptCadre[key] || 0) + 1;
  });

  const deptMarked: Record<string, number> = {};
  (deptAttToday || []).forEach((a: any) => {
    const d = a.dept_units?.department;
    if (!d) return;
    const key = d === 'sewing_quality' || d === 'knitting_quality' ? 'quality' : d;
    deptMarked[key] = (deptMarked[key] || 0) + 1;
  });

  const departments = [
    {
      key: 'sewing',
      title: 'Sewing Department',
      subtitle: 'All Sewing Modules & Lines',
      href: '/sewing',
      cadre: sewingCadre,
      marked: sewingMarked,
      icon: Activity,
      accent: 'from-cyan-500 to-blue-600',
      border: 'hover:border-cyan-500/60',
      badge: 'text-cyan-300 bg-cyan-950/50 border-cyan-800/60',
    },
    {
      key: 'knitting',
      title: 'Knitting',
      subtitle: '4 Shifts (General, A, B, C) • Operations & Technical',
      href: '/department/knitting',
      cadre: deptCadre['knitting'] || 0,
      marked: deptMarked['knitting'] || 0,
      icon: LayoutGrid,
      accent: 'from-indigo-500 to-purple-600',
      border: 'hover:border-indigo-500/60',
      badge: 'text-indigo-300 bg-indigo-950/50 border-indigo-800/60',
    },
    {
      key: 'rmw',
      title: 'Raw Material Warehouse (RMW)',
      subtitle: 'All RMW Staff & Team Members',
      href: '/department/rmw',
      cadre: deptCadre['rmw'] || 0,
      marked: deptMarked['rmw'] || 0,
      icon: Users,
      accent: 'from-amber-500 to-orange-600',
      border: 'hover:border-amber-500/60',
      badge: 'text-amber-300 bg-amber-950/50 border-amber-800/60',
    },
    {
      key: 'fg',
      title: 'Finished Goods (FG)',
      subtitle: 'Finished Goods Warehouse',
      href: '/department/fg',
      cadre: deptCadre['fg'] || 0,
      marked: deptMarked['fg'] || 0,
      icon: CheckCircle2,
      accent: 'from-emerald-500 to-teal-600',
      border: 'hover:border-emerald-500/60',
      badge: 'text-emerald-300 bg-emerald-950/50 border-emerald-800/60',
    },
    {
      key: 'quality',
      title: 'Quality Assurance',
      subtitle: 'Sewing Quality (General) & Knitting Quality (4 Shifts)',
      href: '/department/quality',
      cadre: deptCadre['quality'] || 0,
      marked: deptMarked['quality'] || 0,
      icon: Settings,
      accent: 'from-rose-500 to-pink-600',
      border: 'hover:border-rose-500/60',
      badge: 'text-rose-300 bg-rose-950/50 border-rose-800/60',
    },
  ];

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 font-sans text-slate-200 relative overflow-hidden bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: 'url("/bg-fingerprint.png")' }}
    >
      <div className="absolute inset-0 bg-[#070b14]/45"></div>
      <div className="fixed top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-cyan-900/30 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-6xl w-full bg-[#0a1120]/40 backdrop-blur-md p-8 sm:p-12 rounded-3xl shadow-[0_0_40px_rgba(0,0,0,0.8)] border border-slate-600/30 border-t-4 border-t-cyan-500 relative z-10">
        <div className="flex flex-col items-center mb-10">
          <div className="mb-5 flex items-center justify-center drop-shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <img
              src="/logo_transparent.png"
              alt="MAS Matrix Logo"
              className="w-36 h-auto object-contain drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]"
            />
          </div>
          <h1 className="text-4xl font-black bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent mb-2 tracking-tight text-center">
            MAS MATRIX
          </h1>
          <h2 className="text-xs font-bold text-cyan-400 uppercase tracking-[0.3em] bg-cyan-900/30 border border-cyan-800/50 px-4 py-1.5 rounded-full mt-2 shadow-inner">
            Plant Attendance System
          </h2>
        </div>

        {/* Top Action Bar */}
        <div className="pb-6 mb-8 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <OverallStatusButton />
            <DailyStatusButton />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="flex items-center justify-center gap-2 bg-[#1f2937]/80 border border-slate-700 hover:border-cyan-500/50 text-slate-300 px-5 py-3 rounded-xl text-sm font-bold transition-all hover:bg-[#1f2937]"
            >
              <Settings className="w-4 h-4 text-cyan-400" />
              Sewing Admin
            </Link>
            <Link
              href="/dept-admin"
              className="flex items-center justify-center gap-2 bg-[#1f2937]/80 border border-slate-700 hover:border-indigo-500/50 text-slate-300 px-5 py-3 rounded-xl text-sm font-bold transition-all hover:bg-[#1f2937]"
            >
              <Settings className="w-4 h-4 text-indigo-400" />
              Plant Dept Admin
            </Link>
          </div>
        </div>

        <p className="text-sm font-semibold text-slate-400 mb-6 flex items-center gap-2 justify-center">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_10px_rgba(6,182,212,0.8)]"></span>
          Select Your Department
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept) => {
            const Icon = dept.icon;
            const isComplete = dept.cadre > 0 && dept.marked >= dept.cadre;
            return (
              <Link
                key={dept.key}
                href={dept.href}
                className={`group relative overflow-hidden p-6 bg-[#111827]/70 border border-slate-700/60 ${dept.border} rounded-2xl transition-all duration-300 hover:bg-[#162033]/90 hover:shadow-[0_0_25px_rgba(6,182,212,0.15)] flex flex-col justify-between min-h-[160px]`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${dept.accent} shadow-lg`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
                </div>

                <div className="mt-4">
                  <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {dept.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">{dept.subtitle}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${dept.badge}`}>
                    Cadre: {dept.cadre}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${
                      isComplete
                        ? 'text-emerald-300 bg-emerald-950/50 border-emerald-700/50'
                        : dept.marked > 0
                          ? 'text-yellow-300 bg-yellow-950/50 border-yellow-700/50'
                          : 'text-slate-400 bg-slate-800/50 border-slate-700/50'
                    }`}
                  >
                    {dept.marked}/{dept.cadre} Marked
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <Footer />
    </div>
  );
}
