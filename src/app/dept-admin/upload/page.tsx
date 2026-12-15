/* eslint-disable */
'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { parseDepartmentCadreExcel, ParseResult } from '@/lib/departments';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function DeptAdminUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ParseResult | null>(null);
  const [parseError, setParseError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

  const handleFileSelect = async (selected: File | null) => {
    setFile(selected);
    setPreview(null);
    setParseError('');
    setDone(false);
    setLogs([]);
    if (!selected) return;

    try {
      const buf = await selected.arrayBuffer();
      const result = parseDepartmentCadreExcel(buf);
      setPreview(result);
    } catch (err: any) {
      setParseError(err?.message || 'Failed to parse Excel file.');
    }
  };

  const handleSync = async () => {
    if (!preview || preview.members.length === 0) return;
    setUploading(true);
    setDone(false);
    setLogs([]);
    addLog(`Starting isolated cadre sync (${preview.members.length} members)...`);

    try {
      // 1. Fetch existing dept_units
      const { data: existingUnits, error: unitsErr } = await supabase
        .from('dept_units')
        .select('*');

      if (unitsErr) {
        throw new Error(
          `Database error reading dept_units: ${unitsErr.message}. Make sure you ran supabase/schema_departments.sql in Supabase.`
        );
      }

      const unitMap = new Map<string, string>();
      (existingUnits || []).forEach((u: any) => {
        const key = `${u.department}|${u.shift || ''}|${u.sub_section || ''}`;
        unitMap.set(key, u.id);
      });

      // 2. Create any missing units
      const uniqueUnits = new Map<
        string,
        { department: string; shift: string | null; sub_section: string | null; name: string }
      >();
      preview.members.forEach(m => {
        const key = `${m.department}|${m.shift || ''}|${m.sub_section || ''}`;
        if (!unitMap.has(key) && !uniqueUnits.has(key)) {
          uniqueUnits.set(key, {
            department: m.department,
            shift: m.shift,
            sub_section: m.sub_section,
            name: m.unitName,
          });
        }
      });

      if (uniqueUnits.size > 0) {
        const toCreate = Array.from(uniqueUnits.values()).map(u => ({
          ...u,
          is_active: true,
        }));
        const { data: insertedUnits, error: insUnitErr } = await supabase
          .from('dept_units')
          .insert(toCreate)
          .select();
        if (insUnitErr) throw new Error('Error creating units: ' + insUnitErr.message);
        (insertedUnits || []).forEach((u: any) => {
          const key = `${u.department}|${u.shift || ''}|${u.sub_section || ''}`;
          unitMap.set(key, u.id);
        });
        addLog(`Created ${insertedUnits?.length || 0} missing unit(s).`);
      }

      // 3. Clear old dept_members (Sewing team_members is NEVER touched)
      addLog('Clearing previous non-sewing cadre (dept_members)...');
      const { error: delErr } = await supabase
        .from('dept_members')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (delErr) throw new Error('Error clearing old dept_members: ' + delErr.message);

      // 4. Insert in batches of 200
      const rowsToInsert = preview.members.map(m => {
        const key = `${m.department}|${m.shift || ''}|${m.sub_section || ''}`;
        return {
          name: m.name,
          epf: m.epf,
          gender: m.gender,
          role: m.role,
          unit_id: unitMap.get(key) || null,
          department: m.department,
          shift: m.shift,
          sub_section: m.sub_section,
        };
      });

      const batchSize = 200;
      for (let i = 0; i < rowsToInsert.length; i += batchSize) {
        const batch = rowsToInsert.slice(i, i + batchSize);
        const { error: insErr } = await supabase.from('dept_members').insert(batch);
        if (insErr) throw new Error(`Batch insert error: ${insErr.message}`);
        addLog(`Inserted ${Math.min(i + batchSize, rowsToInsert.length)} / ${rowsToInsert.length} members...`);
      }

      addLog('Sync completed successfully! Sewing cadre was not modified.');
      setDone(true);
    } catch (err: any) {
      addLog(`ERROR: ${err?.message || 'Unknown error'}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Upload Department Cadre (Excel)</h1>
        <p className="text-slate-400 text-sm mt-1">
          Upload <code className="text-indigo-300">MAS Employee Info Summary Report.xlsx</code>.
          Only Active Staff, Team Members, Team Leaders &amp; Group Leaders for Knitting, RMW, FG, and Quality are imported.
        </p>
      </div>

      <div className="bg-emerald-950/30 border border-emerald-700/40 rounded-2xl p-4 flex items-start gap-3 text-sm text-emerald-300">
        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <strong>Sewing Protection Active:</strong> All <code>Sewing (BU) - MX</code> rows are automatically excluded, and this uploader only writes to <code>dept_members</code> — your existing Sewing cadre is 100% safe.
        </div>
      </div>

      {/* File Dropzone */}
      <label className="block border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-2xl p-10 text-center cursor-pointer bg-[#0a101d] transition-colors">
        <UploadCloud className="w-12 h-12 text-indigo-400 mx-auto mb-3" />
        <p className="text-white font-bold">
          {file ? file.name : 'Click to select MAS Employee Info Summary Report (.xlsx)'}
        </p>
        <p className="text-xs text-slate-400 mt-1">Supports .xlsx / .xls files</p>
        <input
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
        />
      </label>

      {parseError && (
        <div className="bg-red-950/40 border border-red-700/50 rounded-xl p-4 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {parseError}
        </div>
      )}

      {preview && (
        <div className="bg-[#0a101d] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-white">Filter Preview</h2>
            <button
              onClick={handleSync}
              disabled={uploading || preview.members.length === 0}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-2 text-sm shadow-lg"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm &amp; Upload ({preview.stats.accepted} Members)
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-[#111827] p-3 rounded-xl border border-slate-800">
              <div className="text-slate-400">Accepted</div>
              <div className="text-xl font-black text-emerald-400">{preview.stats.accepted}</div>
            </div>
            <div className="bg-[#111827] p-3 rounded-xl border border-slate-800">
              <div className="text-slate-400">Sewing Excluded</div>
              <div className="text-xl font-black text-cyan-400">{preview.stats.skippedSewing}</div>
            </div>
            <div className="bg-[#111827] p-3 rounded-xl border border-slate-800">
              <div className="text-slate-400">Inactive Skipped</div>
              <div className="text-xl font-black text-slate-400">{preview.stats.skippedInactive}</div>
            </div>
            <div className="bg-[#111827] p-3 rounded-xl border border-slate-800">
              <div className="text-slate-400">Exec/Mgr Skipped</div>
              <div className="text-xl font-black text-amber-400">{preview.stats.skippedGrade}</div>
            </div>
            <div className="bg-[#111827] p-3 rounded-xl border border-slate-800">
              <div className="text-slate-400">Other Depts</div>
              <div className="text-xl font-black text-slate-400">{preview.stats.skippedOtherDept}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {Object.entries(preview.unitCounts)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([unit, count]) => (
                <div
                  key={unit}
                  className="flex justify-between items-center bg-[#111827] px-4 py-2.5 rounded-lg border border-slate-800/80"
                >
                  <span className="text-slate-200 font-medium">{unit}</span>
                  <span className="font-bold text-indigo-400">{count}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {logs.length > 0 && (
        <div
          className={`rounded-2xl p-5 border text-xs font-mono space-y-1 ${
            done
              ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-300'
              : 'bg-[#0a101d] border-slate-800 text-slate-300'
          }`}
        >
          {logs.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      )}
    </div>
  );
}
