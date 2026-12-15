/* eslint-disable */
import { supabase } from '@/lib/supabase';
import AttendanceForm from '@/app/mark/[moduleId]/AttendanceForm';
import { notFound } from 'next/navigation';

export const revalidate = 0;

export default async function MarkDeptAttendancePage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;

  const { data: unitData } = await supabase
    .from('dept_units')
    .select('*')
    .eq('id', unitId)
    .single();

  if (!unitData) {
    return notFound();
  }

  const { data: rawMembers } = await supabase
    .from('dept_members')
    .select('id, name, epf, gender, role')
    .eq('unit_id', unitId);

  const members = (rawMembers || []).sort((a, b) => {
    const epfA = parseInt(a.epf, 10);
    const epfB = parseInt(b.epf, 10);
    if (isNaN(epfA) && isNaN(epfB)) return a.epf.localeCompare(b.epf);
    if (isNaN(epfA)) return 1;
    if (isNaN(epfB)) return -1;
    return epfA - epfB;
  });

  const { data: reasons } = await supabase.from('absence_reasons').select('*');

  const today = new Date().toISOString().split('T')[0];
  const { data: existingAttendance } = await supabase
    .from('dept_attendance')
    .select('member_id, status, category, reason_id')
    .eq('unit_id', unitId)
    .eq('date', today);

  const pageDept =
    unitData.department === 'sewing_quality' || unitData.department === 'knitting_quality'
      ? 'quality'
      : unitData.department;

  return (
    <div
      className="min-h-screen flex flex-col items-center py-12 px-4 sm:px-8 font-sans text-slate-200 relative overflow-hidden bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: 'url("/bg-fingerprint.png")' }}
    >
      <div className="absolute inset-0 bg-[#070b14]/40"></div>

      <div className="max-w-7xl w-full relative z-10">
        <AttendanceForm
          moduleId={unitData.id}
          moduleName={unitData.name}
          members={members}
          reasons={reasons || []}
          existingData={existingAttendance || []}
          tableName="dept_attendance"
          unitColumn="unit_id"
          backHref={`/department/${pageDept}`}
          redirectAfterSubmit={`/department/${pageDept}/status`}
        />
      </div>
    </div>
  );
}
