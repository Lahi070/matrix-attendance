/* eslint-disable */
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Users, UploadCloud, CheckCircle2, XCircle, Activity } from 'lucide-react';
import { DEPT_LABELS, DeptKey } from '@/lib/departments';

export const revalidate = 0;

export default async function DeptAdminDashboard() {
  const today = new Date().toISOString().split('T')[0];

  const { data: units } = await supabase.from('dept_units').select('*').order('name');
  const { data: members } = await supabase.from('dept_members').select('id, department, role');
  const { data: attToday } = await supabase
    .from('dept_attendance')
    .select('status, category')
    .eq('date', today);

  const totalMembers = (members || []).length;
  const totalMarked = (attToday || []).length;
  const totalPresent = (attToday || []).filter(a => a.status === 'Present').length;
  const totalAbsent = (attToday || []).filter(
    a => a.status === 'Absent' && a.category !== 'Maternity'
  ).length;

  const byDept: Record<string, number> = {};
  (members || []).forEach((m: any) => {
    byDept[m.department] = (byDept[m.department] || 0) + 1;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Plant Dept Admin Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">
            Isolated management for Knitting, RMW, FG, and Quality (Sewing is untouched)
          </p>
        </div>
        <Link
          href="/dept-admin/upload"
          className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg"
        >
          <UploadCloud className="w-4 h-4" />
          Upload Excel Cadre
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111827]/80 border border-slate-700/60 rounded-2xl p-5">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-400">
            <span>Total Dept Cadre</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-3xl font-black text-white mt-2">{totalMembers}</p>
          <p className="text-xs text-slate-400 mt-1">{(units || []).length} units configured</p>
        </div>

        <div className="bg-[#111827]/80 border border-slate-700/60 rounded-2xl p-5">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-400">
            <span>Marked Today</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-3xl font-black text-cyan-400 mt-2">{totalMarked}</p>
        </div>

        <div className="bg-[#111827]/80 border border-emerald-700/40 rounded-2xl p-5">
          <div className="flex justify-between text-xs font-bold uppercase text-emerald-400">
            <span>Present Today</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-3xl font-black text-emerald-400 mt-2">{totalPresent}</p>
        </div>

        <div className="bg-[#111827]/80 border border-rose-700/40 rounded-2xl p-5">
          <div className="flex justify-between text-xs font-bold uppercase text-rose-400">
            <span>Absent Today</span>
            <XCircle className="w-4 h-4" />
          </div>
          <p className="text-3xl font-black text-rose-400 mt-2">{totalAbsent}</p>
        </div>
      </div>

      <div className="bg-[#0a101d] border border-slate-800 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-white mb-4">Cadre by Department</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(['knitting', 'rmw', 'fg', 'sewing_quality', 'knitting_quality'] as DeptKey[]).map(
            (key) => (
              <div
                key={key}
                className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between"
              >
                <span className="font-semibold text-slate-200">{DEPT_LABELS[key]}</span>
                <span className="text-lg font-black text-indigo-400">{byDept[key] || 0}</span>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
