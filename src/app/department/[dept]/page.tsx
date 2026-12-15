/* eslint-disable */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Activity, ChevronRight, Settings, LayoutGrid } from 'lucide-react';
import Footer from '@/components/Footer';
import HomeButton from '@/components/HomeButton';
import OverallStatusButton from '@/components/OverallStatusButton';
import { SHIFTS, DeptUnit } from '@/lib/departments';

export const revalidate = 0;

const VALID_DEPTS = ['knitting', 'rmw', 'fg', 'quality'] as const;
type PageDept = (typeof VALID_DEPTS)[number];

const PAGE_META: Record<PageDept, { title: string; subtitle: string }> = {
  knitting: {
    title: 'Knitting Department',
    subtitle: 'Select Shift & Sub-Section (Operations / Technical)',
  },
  rmw: {
    title: 'Raw Material Warehouse (RMW)',
    subtitle: 'All RMW Staff & Team Members',
  },
  fg: {
    title: 'Finished Goods (FG)',
    subtitle: 'Finished Goods Warehouse',
  },
  quality: {
    title: 'Quality Assurance',
    subtitle: 'Sewing Quality (General Shift) & Knitting Quality (4 Shifts)',
  },
};

export default async function DepartmentHomePage({ params }: { params: Promise<{ dept: string }> }) {
  const { dept } = await params;
  if (!VALID_DEPTS.includes(dept as PageDept)) {
    return notFound();
  }
  const pageDept = dept as PageDept;
  const meta = PAGE_META[pageDept];

  const dbDepts =
    pageDept === 'quality' ? ['sewing_quality', 'knitting_quality'] : [pageDept];

  const { data: unitsRaw } = await supabase
    .from('dept_units')
    .select('*')
    .in('department', dbDepts);

  const units: DeptUnit[] = (unitsRaw || []) as DeptUnit[];

  const { data: membersRaw } = await supabase
    .from('dept_members')
    .select('unit_id')
    .in('department', dbDepts);

  const cadreByUnit: Record<string, number> = {};
  (membersRaw || []).forEach((m: any) => {
    if (m.unit_id) cadreByUnit[m.unit_id] = (cadreByUnit[m.unit_id] || 0) + 1;
  });

  const today = new Date().toISOString().split('T')[0];
  const unitIds = units.map(u => u.id);
  const { data: attToday } = unitIds.length
    ? await supabase
        .from('dept_attendance')
        .select('unit_id')
        .in('unit_id', unitIds)
        .eq('date', today)
    : { data: [] };

  const markedByUnit: Record<string, number> = {};
  (attToday || []).forEach((a: any) => {
    if (a.unit_id) markedByUnit[a.unit_id] = (markedByUnit[a.unit_id] || 0) + 1;
  });

  const renderUnitCard = (unit: DeptUnit, labelOverride?: string) => {
    const cadre = cadreByUnit[unit.id] || 0;
    const marked = markedByUnit[unit.id] || 0;
    const isComplete = cadre > 0 && marked >= cadre;
    const isStarted = marked > 0;
    const isDisabled = !unit.is_active;

    return (
      <Link
        key={unit.id}
        href={isDisabled ? '#' : `/department/mark/${unit.id}`}
        className={`group relative overflow-hidden p-5 border rounded-2xl transition-all duration-300 flex flex-col justify-between ${
          isDisabled
            ? 'bg-slate-800/40 border-slate-700/50 opacity-75 cursor-not-allowed pointer-events-none'
            : isComplete
              ? 'bg-emerald-900/20 border-emerald-500/40 hover:border-emerald-400/60 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]'
              : isStarted
                ? 'bg-yellow-900/10 border-yellow-500/30 hover:border-yellow-400/50 hover:shadow-[0_0_20px_rgba(234,179,8,0.15)]'
                : 'bg-[#1f2937]/50 border-slate-700/50 hover:border-cyan-500/50 hover:bg-[#1f2937]/80 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]'
        }`}
      >
        <div className="flex justify-between items-center mb-3">
          <div className="font-bold text-lg text-slate-100 group-hover:text-cyan-400 transition-colors flex items-center gap-2">
            {unit.sub_section ? (
              <LayoutGrid className="w-4 h-4 text-cyan-400 shrink-0" />
            ) : null}
            <span>{labelOverride || unit.name}</span>
          </div>
          <div className="flex items-center gap-2">
            {!isDisabled && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  isComplete
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                    : isStarted
                      ? 'bg-yellow-500/15 border-yellow-500/30 text-yellow-400'
                      : 'bg-slate-700/40 border-slate-600/40 text-slate-400'
                }`}
              >
                {isComplete ? '✓ Complete' : isStarted ? '…In Progress' : '○ Pending'}
              </span>
            )}
            <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {unit.responsible_leader && (
            <div className="text-xs font-medium text-slate-400 bg-[#0f172a] px-3 py-1 rounded-lg border border-slate-700/50">
              {unit.responsible_leader}
            </div>
          )}
          <div className="text-[10px] font-bold text-cyan-300 uppercase tracking-widest bg-cyan-950/40 border border-cyan-800/50 px-2.5 py-1 rounded-lg">
            Cadre: {cadre}
          </div>
          {isStarted && (
            <div
              className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg ${
                isComplete
                  ? 'text-emerald-300 bg-emerald-950/40 border border-emerald-800/50'
                  : 'text-yellow-300 bg-yellow-950/40 border border-yellow-800/50'
              }`}
            >
              {marked}/{cadre} marked
            </div>
          )}
        </div>
      </Link>
    );
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 font-sans text-slate-200 relative overflow-hidden bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: 'url("/bg-fingerprint.png")' }}
    >
      <div className="absolute inset-0 bg-[#070b14]/45"></div>
      <div className="fixed top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-cyan-900/30 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-7xl w-full bg-[#0a1120]/40 backdrop-blur-md p-8 sm:p-12 rounded-3xl shadow-[0_0_40px_rgba(0,0,0,0.8)] border border-slate-600/30 border-t-4 border-t-cyan-500 relative z-10">
        <div className="flex flex-col items-center mb-10">
          <div className="mb-4 flex items-center justify-center drop-shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <img
              src="/logo_transparent.png"
              alt="MAS Matrix Logo"
              className="w-32 h-auto object-contain drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]"
            />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent tracking-tight text-center">
            {meta.title}
          </h1>
          <p className="text-xs font-bold text-cyan-400 uppercase tracking-[0.2em] bg-cyan-900/30 border border-cyan-800/50 px-4 py-1.5 rounded-full mt-3">
            {meta.subtitle}
          </p>
        </div>

        {/* Top Action Bar */}
        <div className="pb-6 mb-8 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <HomeButton href="/" label="Departments" />
            <Link
              href={`/department/${pageDept}/status`}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]"
            >
              <Activity className="w-5 h-5" />
              Daily Status
            </Link>
            <OverallStatusButton />
          </div>
          <Link
            href="/dept-admin"
            className="flex items-center justify-center gap-2 bg-[#1f2937]/80 border border-slate-700 hover:border-indigo-500/50 text-slate-300 px-5 py-3 rounded-xl text-sm font-bold transition-all hover:bg-[#1f2937]"
          >
            <Settings className="w-4 h-4 text-indigo-400" />
            Plant Dept Admin
          </Link>
        </div>

        {units.length === 0 ? (
          <div className="p-10 text-center bg-[#111827]/60 border border-dashed border-slate-700 rounded-2xl">
            <p className="text-slate-300 font-semibold text-lg mb-2">No units or cadre loaded yet</p>
            <p className="text-slate-400 text-sm mb-5">
              Please run the department schema SQL and upload the Excel cadre from Plant Dept Admin.
            </p>
            <Link
              href="/dept-admin/upload"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-colors"
            >
              Go to Cadre Upload
            </Link>
          </div>
        ) : pageDept === 'knitting' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SHIFTS.map((shift) => {
              const shiftUnits = units
                .filter(u => u.shift === shift)
                .sort((a, b) => (a.sub_section || '').localeCompare(b.sub_section || ''));
              const shiftLabel = shift === 'General' ? 'General Shift' : `Shift ${shift}`;
              return (
                <div
                  key={shift}
                  className="bg-[#111827]/60 border border-slate-700/60 rounded-2xl p-6 space-y-4"
                >
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <Activity className="w-5 h-5 text-cyan-400" />
                    <h3 className="text-lg font-extrabold text-white tracking-wide">{shiftLabel}</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {shiftUnits.map(u => renderUnitCard(u, u.sub_section || u.name))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : pageDept === 'quality' ? (
          <div className="space-y-8">
            {/* Subsection 1: Sewing Quality */}
            <div className="bg-[#111827]/60 border border-slate-700/60 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-xl font-extrabold text-white">1. Sewing Quality</h3>
                  <p className="text-xs text-slate-400 mt-0.5">General Shift Only (QA Post Knitting & QA - MX)</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {units
                  .filter(u => u.department === 'sewing_quality')
                  .map(u => renderUnitCard(u))}
              </div>
            </div>

            {/* Subsection 2: Knitting Quality */}
            <div className="bg-[#111827]/60 border border-slate-700/60 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-xl font-extrabold text-white">2. Knitting Quality</h3>
                  <p className="text-xs text-slate-400 mt-0.5">4 Shifts (General, Shift A, Shift B, Shift C)</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SHIFTS.map(shift => {
                  const u = units.find(x => x.department === 'knitting_quality' && x.shift === shift);
                  if (!u) return null;
                  return renderUnitCard(u, shift === 'General' ? 'General Shift' : `Shift ${shift}`);
                })}
              </div>
            </div>
          </div>
        ) : (
          /* RMW & FG: single unit without shift split */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto">
            {units.map(u => renderUnitCard(u))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
