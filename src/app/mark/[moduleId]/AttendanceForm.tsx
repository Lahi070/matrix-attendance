'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import HomeButton from '@/components/HomeButton';

type Member = { id: string; name: string; epf: string; gender: string; role: string };
type Reason = { id: string; category: string; reason_text: string };

interface Props {
  moduleId: string;
  moduleName: string;
  members: Member[];
  reasons: Reason[];
  existingData?: { member_id: string; status: string; category: string | null; reason_id: string | null }[];
  tableName?: 'attendance' | 'dept_attendance';
  unitColumn?: 'module_id' | 'unit_id';
  backHref?: string;
  redirectAfterSubmit?: string;
}

export default function AttendanceForm({
  moduleId,
  moduleName,
  members,
  reasons,
  existingData = [],
  tableName = 'attendance',
  unitColumn = 'module_id',
  backHref = '/',
  redirectAfterSubmit = '/status',
}: Props) {
  const router = useRouter();
  const [attendance, setAttendance] = useState<Record<string, { status: string; category?: string; reason_id?: string }>>(() => {
    const initialState: Record<string, { status: string; category?: string; reason_id?: string }> = {};
    
    // Create a map of existing data for fast lookup
    const existingMap = new Map();
    existingData.forEach(d => {
      existingMap.set(d.member_id, d);
    });

    members.forEach(member => {
      const saved = existingMap.get(member.id);
      if (saved) {
        initialState[member.id] = { 
          status: saved.status, 
          category: saved.category || '', 
          reason_id: saved.reason_id || '' 
        };
      } else {
        initialState[member.id] = { status: 'Present', category: '', reason_id: '' };
      }
    });
    return initialState;
  });
  const [error, setError] = useState('');
  const [errorIds, setErrorIds] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categories = ['Planning leave', 'Inform leave', 'Maternity', 'Not inform leave', 'Dutypay', 'Half day', 'Shift'];

  const getFilteredReasons = (category: string) => {
    // No specific reasons needed for Maternity or Shift - just the category is enough.
    if (category === 'Maternity' || category === 'Shift') {
      return [];
    }

    if (category === 'Inform leave') {
      return reasons.filter(r => r.category === 'Inform leave' && !r.reason_text.toLowerCase().includes('maternity'));
    }

    if (category === 'Planning leave' || category === 'Dutypay') {
      const ownReasons = reasons.filter(r => r.category === category);
      const informReasons = reasons.filter(r => r.category === 'Inform leave' && !r.reason_text.toLowerCase().includes('maternity'));
      
      // Combine and filter out duplicates if any
      const combined = [...ownReasons, ...informReasons];
      const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
      return unique;
    }

    return reasons.filter(r => r.category === category);
  };

  const handleStatusChange = (memberId: string, status: string) => {
    setAttendance((prev) => ({
      ...prev,
      [memberId]: { status, category: '', reason_id: '' },
    }));
    // Clear error for this row
    if (errorIds.has(memberId)) {
      const newErrorIds = new Set(errorIds);
      newErrorIds.delete(memberId);
      setErrorIds(newErrorIds);
    }
  };

  const handleCategoryChange = (memberId: string, category: string) => {
    setAttendance((prev) => ({
      ...prev,
      [memberId]: { ...prev[memberId], category, reason_id: '' },
    }));
  };

  const handleReasonChange = (memberId: string, reason_id: string) => {
    setAttendance((prev) => ({
      ...prev,
      [memberId]: { ...prev[memberId], reason_id },
    }));
    if (errorIds.has(memberId)) {
      const newErrorIds = new Set(errorIds);
      newErrorIds.delete(memberId);
      setErrorIds(newErrorIds);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const newErrorIds = new Set<string>();

    // Validation
    for (const member of members) {
      const record = attendance[member.id];
      if (!record || !record.status) {
        newErrorIds.add(member.id);
      } else if (record.status === 'Absent') {
        if (!record.category) {
          newErrorIds.add(member.id);
        } else {
          const availableReasons = getFilteredReasons(record.category);
          if (availableReasons.length > 0 && !record.reason_id) {
            newErrorIds.add(member.id);
          }
        }
      }
    }

    if (newErrorIds.size > 0) {
      setErrorIds(newErrorIds);
      setError(`Cannot submit. You missed marking attendance or reasons for ${newErrorIds.size} team member(s). See highlighted rows.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    const recordsToInsert = members.map((member) => ({
      [unitColumn]: moduleId,
      member_id: member.id,
      status: attendance[member.id].status,
      category: attendance[member.id].category || null,
      reason_id: attendance[member.id].reason_id || null,
      date: new Date().toISOString().split('T')[0],
    }));

    await supabase
      .from(tableName)
      .delete()
      .eq(unitColumn, moduleId)
      .eq('date', new Date().toISOString().split('T')[0]);

    const { error: insertError } = await supabase.from(tableName).insert(recordsToInsert);

    setIsSubmitting(false);

    if (insertError) {
      setError('Error saving attendance: ' + insertError.message);
    } else {
      router.push(redirectAfterSubmit);
    }
  };

  return (
    <div className="w-full font-sans pb-20 text-slate-200">
      <div className="max-w-7xl mx-auto bg-[#0a1120]/30 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden border border-slate-600/30">
        
        {/* Header */}
        <div className="bg-[#070b14]/50 border-b border-slate-700/50 p-6 md:px-10 md:py-8 text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
          <div className="relative z-10">
            <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
              {moduleName}
            </h1>
            <p className="text-cyan-400 font-medium mt-1 tracking-wide">
              ATTENDANCE &bull; {new Date().toLocaleDateString('en-GB')}
            </p>
          </div>
          <HomeButton 
            label="Back" 
            href={backHref}
            className="relative z-10 bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-600 px-4 py-2 rounded-lg transition-colors text-sm font-semibold flex items-center gap-2" 
          />
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-10 bg-transparent">
          {error && (
            <div className="bg-red-950/30 border-l-4 border-red-500 p-4 mb-8 rounded-r-lg shadow-sm flex items-start gap-3 animate-pulse">
              <AlertCircle className="text-red-500 w-6 h-6 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-red-400 font-bold text-lg">Incomplete Submission</h3>
                <p className="text-red-500 font-medium">{error}</p>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-800 shadow-sm bg-slate-950">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="p-4 w-12 text-center">#</th>
                  <th className="p-4 w-24">EPF</th>
                  <th className="p-4">Name</th>
                  <th className="p-4 text-center w-40">Status</th>
                  <th className="p-4 w-1/3">Absence Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {members.map((member, index) => {
                  const record = attendance[member.id] || {};
                  const hasError = errorIds.has(member.id);
                  
                  return (
                    <tr key={member.id} className={`transition-colors ${hasError ? 'bg-red-950/20' : 'hover:bg-slate-900/50'}`}>
                      <td className="p-4 font-bold text-slate-500 text-center text-sm">{index + 1}</td>
                      <td className="p-4 font-bold text-slate-200">
                        {member.epf}
                        {hasError && <AlertCircle className="w-4 h-4 text-red-500 inline ml-2" />}
                      </td>
                      <td className="p-4 font-medium text-slate-300">
                        {member.name}
                        <div className="text-xs text-slate-500 font-normal mt-0.5">{member.role || member.gender}</div>
                      </td>
                      
                      <td className="p-4">
                        <div className="flex gap-2 justify-center">
                          <label className={`cursor-pointer px-4 py-2 rounded-lg text-sm font-bold border transition-all ${
                            record.status === 'Present' 
                              ? 'bg-green-950/40 border-green-500/50 text-green-400 shadow-sm' 
                              : hasError ? 'bg-slate-950 border-red-500/50 text-slate-400 hover:bg-slate-900' : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900 hover:border-slate-700'
                          }`}>
                            <input 
                              type="radio" 
                              name={`status-${member.id}`} 
                              value="Present" 
                              className="hidden"
                              checked={record.status === 'Present'}
                              onChange={() => handleStatusChange(member.id, 'Present')}
                            />
                            Present
                          </label>
                          <label className={`cursor-pointer px-4 py-2 rounded-lg text-sm font-bold border transition-all ${
                            record.status === 'Absent' 
                              ? 'bg-red-950/40 border-red-500/50 text-red-400 shadow-sm' 
                              : hasError ? 'bg-slate-950 border-red-500/50 text-slate-400 hover:bg-slate-900' : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900 hover:border-slate-700'
                          }`}>
                            <input 
                              type="radio" 
                              name={`status-${member.id}`} 
                              value="Absent" 
                              className="hidden"
                              checked={record.status === 'Absent'}
                              onChange={() => handleStatusChange(member.id, 'Absent')}
                            />
                            Absent
                          </label>
                        </div>
                      </td>
                      <td className="p-4">
                        {record.status === 'Absent' ? (
                          <div className="flex flex-col gap-2">
                            <select 
                              className={`w-full border rounded-lg p-2 text-sm focus:ring-slate-500 focus:border-slate-500 outline-none transition-colors font-medium ${(!record.category && hasError) ? 'border-red-500/50 bg-red-950/20 text-red-400' : 'border-slate-800 bg-slate-900 text-slate-300'}`}
                              value={record.category || ''}
                              onChange={(e) => handleCategoryChange(member.id, e.target.value)}
                            >
                              <option value="">-- Leave Category --</option>
                              {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>

                            {record.category && getFilteredReasons(record.category).length > 0 && (
                              <select 
                                className={`w-full border rounded-lg p-2 text-sm focus:ring-slate-500 focus:border-slate-500 outline-none transition-colors font-medium ${(!record.reason_id && hasError) ? 'border-red-500/50 bg-red-950/20 text-red-400' : 'border-slate-800 bg-slate-900 text-slate-300'}`}
                                value={record.reason_id || ''}
                                onChange={(e) => handleReasonChange(member.id, e.target.value)}
                              >
                                <option value="">-- Specific Reason --</option>
                                {getFilteredReasons(record.category).map(r => (
                                  <option key={`${r.id}-${record.category}`} value={r.id}>{r.reason_text}</option>
                                ))}
                              </select>
                            )}
                          </div>
                        ) : (
                          <div className="text-sm text-slate-600 italic px-2">N/A</div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-10 flex justify-end">
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="bg-green-600 hover:bg-green-500 text-white font-bold py-4 px-10 rounded-xl shadow-lg transition-all disabled:opacity-50 flex items-center gap-2 text-lg active:scale-95"
            >
              {isSubmitting ? (
                'Submitting...'
              ) : (
                <>
                  <CheckCircle2 className="w-6 h-6" />
                  Submit Attendance
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
