/* eslint-disable */
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Search } from 'lucide-react';
import { DEPT_LABELS, DeptKey } from '@/lib/departments';

export default function DeptAdminMembersPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [deptFilter, setDeptFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('dept_members')
        .select('id, epf, name, role, gender, department, shift, sub_section')
        .order('department')
        .order('epf');
      setMembers(data || []);
      setLoading(false);
    };
    load();
  }, []);

  const filtered = members.filter(m => {
    if (deptFilter !== 'all' && m.department !== deptFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        String(m.epf).toLowerCase().includes(q) ||
        String(m.name).toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Department Cadre Members</h1>
        <p className="text-slate-400 text-sm mt-1">
          Showing {filtered.length} of {members.length} members (Knitting, RMW, FG, Quality)
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by EPF or Name..."
            className="w-full bg-[#0a101d] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="bg-[#0a101d] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
        >
          <option value="all">All Departments</option>
          {(['knitting', 'rmw', 'fg', 'sewing_quality', 'knitting_quality'] as DeptKey[]).map(k => (
            <option key={k} value={k}>
              {DEPT_LABELS[k]}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-[#0a101d] border border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
              <th className="py-3 px-4">EPF</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Shift</th>
              <th className="py-3 px-4">Sub-Section</th>
              <th className="py-3 px-4">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  Loading members...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  No members found. Upload the Excel cadre first.
                </td>
              </tr>
            ) : (
              filtered.map(m => (
                <tr key={m.id} className="hover:bg-slate-900/50">
                  <td className="py-3 px-4 font-bold text-white">{m.epf}</td>
                  <td className="py-3 px-4 text-slate-300">{m.name}</td>
                  <td className="py-3 px-4 text-indigo-300">
                    {DEPT_LABELS[m.department as DeptKey] || m.department}
                  </td>
                  <td className="py-3 px-4 text-slate-300">{m.shift || '-'}</td>
                  <td className="py-3 px-4 text-slate-300">{m.sub_section || '-'}</td>
                  <td className="py-3 px-4 text-slate-400">{m.role}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
