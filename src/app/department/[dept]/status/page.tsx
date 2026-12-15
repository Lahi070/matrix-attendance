/* eslint-disable */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Users, CheckCircle2, XCircle, Activity, ArrowLeft } from 'lucide-react';
import HomeButton from '@/components/HomeButton';
import OverallStatusButton from '@/components/OverallStatusButton';
import Footer from '@/components/Footer';

export const revalidate = 0;

const VALID_DEPTS = ['knitting', 'rmw', 'fg', 'quality'] as const;
type PageDept = (typeof VALID_DEPTS)[number];

const TITLES: Record<PageDept, string> = {
  knitting: 'Knitting Daily Status',
  rmw: 'Raw Material Warehouse (RMW) Daily Status',
  fg: 'Finished Goods (FG) Daily Status',
  quality: 'Quality Assurance Daily Status',
};

export default async function DepartmentDailyStatusPage({
  params,
}: {
  params: Promise<{ dept: string }>;
}) {
  const { dept } = await params;
  if (!VALID_DEPTS.includes(dept as PageDept)) return notFound();
  const pageDept = dept as PageDept;

  const dbDepts =
    pageDept === 'quality' ? ['sewing_quality', 'knitting_quality'] : [pageDept];

  const today = new Date().toISOString().split('T')[0];

  const { data: units } = await supabase
    .from('dept_units')
    .select('*')
    .in('department', dbDepts)
    .order('name', { ascending: true });

  const { data: members } = await supabase
    .from('dept_members')
    .select('id, unit_id, role')
    .in('department', dbDepts);

  const unitIds = (units || []).map((u: any) => u.id);
  const { data: attendance } = unitIds.length
    ? await supabase
        .from('dept_attendance')
        .select('unit_id, status, category, reason_id, dept_members(name, epf, gender, role)')
        .in('unit_id', unitIds)
        .eq('date', today)
    : { data: [] };

  const { data: reasons } = await supabase.from('absence_reasons').select('id, reason_text');
  const reasonMap: Record<string, string> = {};
  (reasons || []).forEach((r: any) => {
    reasonMap[r.id] = r.reason_text;
  });

  const cadreByUnit: Record<string, number> = {};
  (members || []).forEach((m: any) => {
    if (m.unit_id) cadreByUnit[m.unit_id] = (cadreByUnit[m.unit_id] || 0) + 1;
  });

  const statsByUnit: Record<string, { marked: number; present: number; absent: number }> = {};
  (attendance || []).forEach((a: any) => {
    if (!statsByUnit[a.unit_id]) {
      statsByUnit[a.unit_id] = { marked: 0, present: 0, absent: 0 };
    }
    statsByUnit[a.unit_id].marked++;
    if (a.status === 'Present') statsByUnit[a.unit_id].present++;
    else if (a.status === 'Absent' && a.category !== 'Maternity') statsByUnit[a.unit_id].absent++;
  });

  const totalCadre = (members || []).length;
  const totalMarked = (attendance || []).length;
  const totalPresent = (attendance || []).filter((a: any) => a.status === 'Present').length;
  const totalAbsent = (attendance || []).filter(
    (a: any) => a.status === 'Absent' && a.category !== 'Maternity'
  ).length;
  const absencePct = totalCadre > 0 ? ((totalAbsent / totalCadre) * 100).toFixed(1) : '0.0';

  const unitNameById: Record<string, string> = {};
  (units || []).forEach((u: any) => {
    unitNameById[u.id] = u.name;
  });

  const absentees = (attendance || []).filter((a: any) => a.status === 'Absent');

  return (
    <div
      className="min-h-screen flex flex-col p-4 sm:p-8 font-sans text-slate-200 relative overflow-hidden bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: 'url("/bg-fingerprint.png")' }}
    >
      <div className="absolute inset-0 bg-[#070b14]/60"></div>

      <div className="max-w-7xl w-full mx-auto relative z-10 space-y-8">
        {/* Header */}
        <div className="bg-[#0a1120]/70 backdrop-blur-md border border-slate-700/50 rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">{TITLES[pageDept]}</h1>
            <p className="text-cyan-400 text-sm font-medium mt-1">
              Date: {new Date().toLocaleDateString('en-GB')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <HomeButton href={`/department/${pageDept}`} label="Back to Units" />
            <HomeButton href="/" label="Departments" />
            <OverallStatusButton />
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111827]/85 border border-slate-700/60 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
              <span>Total Cadre</span>
              <Users className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-3xl font-black text-white mt-2">{totalCadre}</p>
            <p className="text-xs text-slate-400 mt-1">{totalMarked} marked today</p>
          </div>

          <div className="bg-[#111827]/85 border border-emerald-700/40 rounded-2xl p-5">
            <div className="flex items-center justify-between text-emerald-400 text-xs font-bold uppercase">
              <span>Present</span>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-emerald-400 mt-2">{totalPresent}</p>
          </div>

          <div className="bg-[#111827]/85 border border-rose-700/40 rounded-2xl p-5">
            <div className="flex items-center justify-between text-rose-400 text-xs font-bold uppercase">
              <span>Absent</span>
              <XCircle className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-rose-400 mt-2">{totalAbsent}</p>
          </div>

          <div className="bg-[#111827]/85 border border-amber-700/40 rounded-2xl p-5">
            <div className="flex items-center justify-between text-amber-400 text-xs font-bold uppercase">
              <span>Absence %</span>
              <Activity className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-amber-400 mt-2">{absencePct}%</p>
          </div>
        </div>

        {/* Unit Breakdown */}
        <div className="bg-[#0a1120]/80 backdrop-blur-md border border-slate-700/50 rounded-3xl p-6 overflow-x-auto">
          <h2 className="text-lg font-bold text-white mb-4">Unit / Shift Breakdown</h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                <th className="py-3 px-4">Unit / Shift</th>
                <th className="py-3 px-4 text-right">Cadre</th>
                <th className="py-3 px-4 text-right">Marked</th>
                <th className="py-3 px-4 text-right">Present</th>
                <th className="py-3 px-4 text-right">Absent</th>
                <th className="py-3 px-4 text-right">Absent %</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(units || []).map((u: any) => {
                const cadre = cadreByUnit[u.id] || 0;
                const st = statsByUnit[u.id] || { marked: 0, present: 0, absent: 0 };
                const pct = cadre > 0 ? ((st.absent / cadre) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={u.id} className="hover:bg-slate-900/50">
                    <td className="py-3 px-4 font-semibold text-slate-200">{u.name}</td>
                    <td className="py-3 px-4 text-right text-slate-300">{cadre}</td>
                    <td className="py-3 px-4 text-right text-cyan-300">{st.marked}</td>
                    <td className="py-3 px-4 text-right text-emerald-400 font-bold">{st.present}</td>
                    <td className="py-3 px-4 text-right text-rose-400 font-bold">{st.absent}</td>
                    <td className="py-3 px-4 text-right text-amber-300">{pct}%</td>
                    <td className="py-3 px-4 text-center">
                      <Link
                        href={`/department/mark/${u.id}`}
                        className="text-xs font-bold text-cyan-400 hover:text-cyan-300 underline"
                      >
                        Mark / Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Absentee Details */}
        <div className="bg-[#0a1120]/80 backdrop-blur-md border border-slate-700/50 rounded-3xl p-6 overflow-x-auto">
          <h2 className="text-lg font-bold text-white mb-4">Today&apos;s Absentees ({absentees.length})</h2>
          {absentees.length === 0 ? (
            <p className="text-slate-400 text-sm">No absentees recorded today.</p>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-3 px-4">EPF</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {absentees.map((a: any, i: number) => (
                  <tr key={i} className="hover:bg-slate-900/50">
                    <td className="py-3 px-4 font-bold text-slate-200">{a.dept_members?.epf}</td>
                    <td className="py-3 px-4 text-slate-300">{a.dept_members?.name}</td>
                    <td className="py-3 px-4 text-slate-400">{a.dept_members?.role}</td>
                    <td className="py-3 px-4 text-cyan-300">{unitNameById[a.unit_id]}</td>
                    <td className="py-3 px-4 text-rose-300">{a.category || '-'}</td>
                    <td className="py-3 px-4 text-slate-300">
                      {a.reason_id ? reasonMap[a.reason_id] || '-' : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
