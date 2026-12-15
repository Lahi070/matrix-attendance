/* eslint-disable */
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Users, CheckCircle2, XCircle, Activity, LayoutGrid } from 'lucide-react';
import HomeButton from '@/components/HomeButton';
import Footer from '@/components/Footer';
import { resolveModules } from '@/lib/modules';
import { DEPT_LABELS, DeptKey } from '@/lib/departments';

export const revalidate = 0;

interface MatrixRow {
  department: string;
  unit: string;
  cadre: number;
  marked: number;
  present: number;
  absent: number;
  href: string;
}

export default async function OverallPlantStatusPage() {
  const today = new Date().toISOString().split('T')[0];

  // 1. Sewing Department (read-only from existing tables)
  const { data: rawModules } = await supabase.from('modules').select('id, name, is_active');
  const activeSewingModules = resolveModules(rawModules || []).filter(m => {
    const n = m.name?.toLowerCase() || '';
    return m.is_active && !n.includes('laying') && !n.includes('needle');
  });
  const activeSewingIds = new Set(activeSewingModules.map(m => m.id));

  const { data: sewingMembers } = await supabase.from('team_members').select('module_id, role');
  const excludedRoles = ['DGM', 'AM', 'Executive', 'Senior Executive'];
  const sewingCadre = (sewingMembers || []).filter(
    m => m.module_id && activeSewingIds.has(m.module_id) && !excludedRoles.includes(m.role || '')
  ).length;

  const { data: sewingAtt } = await supabase
    .from('attendance')
    .select('module_id, status, category')
    .eq('date', today);

  const sewingMarked = (sewingAtt || []).length;
  const sewingPresent = (sewingAtt || []).filter(a => a.status === 'Present').length;
  const sewingAbsent = (sewingAtt || []).filter(
    a => a.status === 'Absent' && a.category !== 'Maternity'
  ).length;

  // 2. Non-Sewing Departments (from dept_units, dept_members, dept_attendance)
  const { data: deptUnits } = await supabase
    .from('dept_units')
    .select('*')
    .eq('is_active', true)
    .order('department', { ascending: true })
    .order('name', { ascending: true });

  const { data: deptMembers } = await supabase.from('dept_members').select('unit_id, department');
  const { data: deptAtt } = await supabase
    .from('dept_attendance')
    .select('unit_id, status, category')
    .eq('date', today);

  const cadreByUnit: Record<string, number> = {};
  (deptMembers || []).forEach((m: any) => {
    if (m.unit_id) cadreByUnit[m.unit_id] = (cadreByUnit[m.unit_id] || 0) + 1;
  });

  const attByUnit: Record<string, { marked: number; present: number; absent: number }> = {};
  (deptAtt || []).forEach((a: any) => {
    if (!attByUnit[a.unit_id]) attByUnit[a.unit_id] = { marked: 0, present: 0, absent: 0 };
    attByUnit[a.unit_id].marked++;
    if (a.status === 'Present') attByUnit[a.unit_id].present++;
    else if (a.status === 'Absent' && a.category !== 'Maternity') attByUnit[a.unit_id].absent++;
  });

  const matrixRows: MatrixRow[] = [
    {
      department: 'Sewing',
      unit: 'All Active Sewing Modules',
      cadre: sewingCadre,
      marked: sewingMarked,
      present: sewingPresent,
      absent: sewingAbsent,
      href: '/status',
    },
    ...(deptUnits || []).map((u: any) => {
      const st = attByUnit[u.id] || { marked: 0, present: 0, absent: 0 };
      const pageDept =
        u.department === 'sewing_quality' || u.department === 'knitting_quality'
          ? 'quality'
          : u.department;
      return {
        department: DEPT_LABELS[u.department as DeptKey] || u.department,
        unit: u.name,
        cadre: cadreByUnit[u.id] || 0,
        marked: st.marked,
        present: st.present,
        absent: st.absent,
        href: `/department/${pageDept}/status`,
      };
    }),
  ];

  // Aggregate Department Summary
  const deptSummaryMap: Record<string, { cadre: number; marked: number; present: number; absent: number; href: string }> = {};
  matrixRows.forEach(r => {
    if (!deptSummaryMap[r.department]) {
      deptSummaryMap[r.department] = { cadre: 0, marked: 0, present: 0, absent: 0, href: r.href };
    }
    deptSummaryMap[r.department].cadre += r.cadre;
    deptSummaryMap[r.department].marked += r.marked;
    deptSummaryMap[r.department].present += r.present;
    deptSummaryMap[r.department].absent += r.absent;
  });

  const plantTotal = matrixRows.reduce(
    (acc, r) => ({
      cadre: acc.cadre + r.cadre,
      marked: acc.marked + r.marked,
      present: acc.present + r.present,
      absent: acc.absent + r.absent,
    }),
    { cadre: 0, marked: 0, present: 0, absent: 0 }
  );

  const plantAbsPct =
    plantTotal.cadre > 0 ? ((plantTotal.absent / plantTotal.cadre) * 100).toFixed(1) : '0.0';
  const plantPresPct =
    plantTotal.cadre > 0 ? ((plantTotal.present / plantTotal.cadre) * 100).toFixed(1) : '0.0';

  return (
    <div
      className="min-h-screen flex flex-col p-4 sm:p-8 font-sans text-slate-200 relative overflow-hidden bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: 'url("/bg-fingerprint.png")' }}
    >
      <div className="absolute inset-0 bg-[#070b14]/65"></div>

      <div className="max-w-7xl w-full mx-auto relative z-10 space-y-8">
        {/* Header */}
        <div className="bg-[#0a1120]/75 backdrop-blur-md border border-slate-700/50 rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg">
              <LayoutGrid className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                MAS MATRIX — Overall Plant Status
              </h1>
              <p className="text-emerald-400 text-sm font-medium mt-0.5">
                Plant-Wide Daily Attendance Matrix • {new Date().toLocaleDateString('en-GB')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <HomeButton href="/" label="Departments" />
            <Link
              href="/status"
              className="bg-cyan-600/20 border border-cyan-500/40 hover:bg-cyan-600/30 text-cyan-300 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors"
            >
              Sewing Status
            </Link>
          </div>
        </div>

        {/* Plant KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111827]/85 border border-slate-700/60 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
              <span>Plant Total Cadre</span>
              <Users className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-3xl font-black text-white mt-2">{plantTotal.cadre}</p>
            <p className="text-xs text-cyan-400 mt-1">{plantTotal.marked} marked today</p>
          </div>

          <div className="bg-[#111827]/85 border border-emerald-700/40 rounded-2xl p-5">
            <div className="flex items-center justify-between text-emerald-400 text-xs font-bold uppercase">
              <span>Total Present</span>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-emerald-400 mt-2">{plantTotal.present}</p>
            <p className="text-xs text-emerald-300/80 mt-1">{plantPresPct}% of cadre</p>
          </div>

          <div className="bg-[#111827]/85 border border-rose-700/40 rounded-2xl p-5">
            <div className="flex items-center justify-between text-rose-400 text-xs font-bold uppercase">
              <span>Total Absent</span>
              <XCircle className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-rose-400 mt-2">{plantTotal.absent}</p>
            <p className="text-xs text-rose-300/80 mt-1">Excludes Maternity</p>
          </div>

          <div className="bg-[#111827]/85 border border-amber-700/40 rounded-2xl p-5">
            <div className="flex items-center justify-between text-amber-400 text-xs font-bold uppercase">
              <span>Plant Absence %</span>
              <Activity className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-amber-400 mt-2">{plantAbsPct}%</p>
          </div>
        </div>

        {/* Department Summary */}
        <div className="bg-[#0a1120]/80 backdrop-blur-md border border-slate-700/50 rounded-3xl p-6 overflow-x-auto">
          <h2 className="text-lg font-bold text-white mb-4">Department Summary</h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-right">Cadre</th>
                <th className="py-3 px-4 text-right">Marked</th>
                <th className="py-3 px-4 text-right">Present</th>
                <th className="py-3 px-4 text-right">Absent</th>
                <th className="py-3 px-4 text-right">Absence %</th>
                <th className="py-3 px-4 text-center">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {Object.entries(deptSummaryMap).map(([deptName, d]) => {
                const pct = d.cadre > 0 ? ((d.absent / d.cadre) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={deptName} className="hover:bg-slate-900/50">
                    <td className="py-3 px-4 font-bold text-white">{deptName}</td>
                    <td className="py-3 px-4 text-right text-slate-300">{d.cadre}</td>
                    <td className="py-3 px-4 text-right text-cyan-300">{d.marked}</td>
                    <td className="py-3 px-4 text-right text-emerald-400 font-bold">{d.present}</td>
                    <td className="py-3 px-4 text-right text-rose-400 font-bold">{d.absent}</td>
                    <td className="py-3 px-4 text-right text-amber-300 font-semibold">{pct}%</td>
                    <td className="py-3 px-4 text-center">
                      <Link href={d.href} className="text-xs font-bold text-cyan-400 hover:text-cyan-300 underline">
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-700 bg-slate-900/70 font-black text-white">
                <td className="py-3.5 px-4">PLANT TOTAL</td>
                <td className="py-3.5 px-4 text-right">{plantTotal.cadre}</td>
                <td className="py-3.5 px-4 text-right text-cyan-300">{plantTotal.marked}</td>
                <td className="py-3.5 px-4 text-right text-emerald-400">{plantTotal.present}</td>
                <td className="py-3.5 px-4 text-right text-rose-400">{plantTotal.absent}</td>
                <td className="py-3.5 px-4 text-right text-amber-300">{plantAbsPct}%</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Full Unit / Shift Matrix */}
        <div className="bg-[#0a1120]/80 backdrop-blur-md border border-slate-700/50 rounded-3xl p-6 overflow-x-auto">
          <h2 className="text-lg font-bold text-white mb-4">Detailed Department &amp; Shift Matrix</h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Unit / Shift</th>
                <th className="py-3 px-4 text-right">Cadre</th>
                <th className="py-3 px-4 text-right">Marked</th>
                <th className="py-3 px-4 text-right">Present</th>
                <th className="py-3 px-4 text-right">Absent</th>
                <th className="py-3 px-4 text-right">Absent %</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {matrixRows.map((r, idx) => {
                const pct = r.cadre > 0 ? ((r.absent / r.cadre) * 100).toFixed(1) : '0.0';
                const complete = r.cadre > 0 && r.marked >= r.cadre;
                const started = r.marked > 0;
                return (
                  <tr key={idx} className="hover:bg-slate-900/50">
                    <td className="py-3 px-4 font-semibold text-slate-300">{r.department}</td>
                    <td className="py-3 px-4 font-medium text-white">{r.unit}</td>
                    <td className="py-3 px-4 text-right text-slate-300">{r.cadre}</td>
                    <td className="py-3 px-4 text-right text-cyan-300">{r.marked}</td>
                    <td className="py-3 px-4 text-right text-emerald-400 font-bold">{r.present}</td>
                    <td className="py-3 px-4 text-right text-rose-400 font-bold">{r.absent}</td>
                    <td className="py-3 px-4 text-right text-amber-300">{pct}%</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                          complete
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                            : started
                              ? 'bg-yellow-500/15 border-yellow-500/30 text-yellow-400'
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        {complete ? 'Complete' : started ? 'In Progress' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Footer />
    </div>
  );
}
