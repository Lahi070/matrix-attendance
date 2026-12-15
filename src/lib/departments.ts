import * as XLSX from 'xlsx';

export type DeptKey = 'knitting' | 'rmw' | 'fg' | 'sewing_quality' | 'knitting_quality';
export type ShiftKey = 'General' | 'A' | 'B' | 'C';
export type SubSectionKey = 'Operations' | 'Technical';

export interface DeptUnit {
  id: string;
  department: DeptKey;
  shift: ShiftKey | null;
  sub_section: SubSectionKey | null;
  name: string;
  responsible_leader: string | null;
  is_active: boolean;
}

export interface ParsedDeptMember {
  epf: string;
  name: string;
  gender: 'Male' | 'Female' | 'N/A';
  role: 'Team Member' | 'Group Leader' | 'Team Leader' | 'Staff';
  department: DeptKey;
  shift: ShiftKey | null;
  sub_section: SubSectionKey | null;
  unitName: string;
}

export interface ParseResult {
  members: ParsedDeptMember[];
  unitCounts: Record<string, number>;
  stats: {
    totalRows: number;
    activeRows: number;
    skippedInactive: number;
    skippedSewing: number;
    skippedOtherDept: number;
    skippedGrade: number;
    accepted: number;
  };
}

export const DEPT_LABELS: Record<DeptKey, string> = {
  knitting: 'Knitting',
  rmw: 'Raw Material Warehouse (RMW)',
  fg: 'Finished Goods (FG)',
  sewing_quality: 'Sewing Quality',
  knitting_quality: 'Knitting Quality',
};

export const SHIFTS: ShiftKey[] = ['General', 'A', 'B', 'C'];
export const KNITTING_SUBSECTIONS: SubSectionKey[] = ['Operations', 'Technical'];

export function mapShiftFromGroup(shiftGroup: string | undefined | null): ShiftKey {
  const s = String(shiftGroup || '').trim();
  if (s.includes('3D2N3O2D3N2O')) return 'A';
  if (s.includes('3N2O3D2N3O2D')) return 'B';
  if (s.includes('3O2D3N2O3D2N')) return 'C';
  return 'General';
}

export function normalizeAllowedGrade(grade: string | undefined | null): ParsedDeptMember['role'] | null {
  const g = String(grade || '').trim().toLowerCase();
  if (g === 'team member' || g === 'tm') return 'Team Member';
  if (g === 'team leader' || g === 'tl') return 'Team Leader';
  if (g === 'group leader' || g === 'gl') return 'Group Leader';
  if (g === 'staff') return 'Staff';
  return null;
}

export function normalizeGender(gender: string | undefined | null): 'Male' | 'Female' | 'N/A' {
  const g = String(gender || '').trim().toLowerCase();
  if (g === 'male' || g === 'm') return 'Male';
  if (g === 'female' || g === 'f') return 'Female';
  return 'N/A';
}

export function getUnitDisplayName(
  department: DeptKey,
  shift: ShiftKey | null,
  subSection: SubSectionKey | null
): string {
  if (department === 'knitting') {
    const sLabel = shift === 'General' ? 'General Shift' : `Shift ${shift}`;
    return `Knitting - ${sLabel} (${subSection || 'Operations'})`;
  }
  if (department === 'rmw') return 'Raw Material Warehouse (RMW)';
  if (department === 'fg') return 'Finished Goods (FG)';
  if (department === 'sewing_quality') return 'Sewing Quality (General Shift)';
  if (department === 'knitting_quality') {
    const sLabel = shift === 'General' ? 'General Shift' : `Shift ${shift}`;
    return `Knitting Quality - ${sLabel}`;
  }
  return department;
}

export function parseDepartmentCadreExcel(buffer: ArrayBuffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });

  // Locate header row (usually row 2, index 1)
  let headerRowIdx = -1;
  for (let i = 0; i < Math.min(10, rawRows.length); i++) {
    const row = rawRows[i];
    if (!Array.isArray(row)) continue;
    const normalized = row.map(c => String(c || '').trim().toLowerCase());
    if (normalized.some(c => c === 'employee no' || c === 'person no') && normalized.includes('department')) {
      headerRowIdx = i;
      break;
    }
  }

  if (headerRowIdx === -1) {
    throw new Error('Could not find header row with "Employee No" and "Department" in the Excel file.');
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { range: headerRowIdx });

  const members: ParsedDeptMember[] = [];
  const unitCounts: Record<string, number> = {};
  const stats = {
    totalRows: rows.length,
    activeRows: 0,
    skippedInactive: 0,
    skippedSewing: 0,
    skippedOtherDept: 0,
    skippedGrade: 0,
    accepted: 0,
  };

  for (const r of rows) {
    const hrStatus = String(r['Assignment Staus(HR Status)'] ?? r['Assignment Status(HR Status)'] ?? '').trim().toLowerCase();
    if (hrStatus !== 'active') {
      stats.skippedInactive++;
      continue;
    }
    stats.activeRows++;

    const deptRaw = String(r['Department'] || '').trim();
    if (deptRaw === 'Sewing (BU) - MX' || deptRaw.toLowerCase().includes('sewing (bu)')) {
      stats.skippedSewing++;
      continue;
    }

    const teamRaw = String(r['Team'] || '').trim();
    const shiftGroup = String(r['Shift Group'] || '').trim();

    let department: DeptKey | null = null;
    let shift: ShiftKey | null = null;
    let subSection: SubSectionKey | null = null;

    if (deptRaw === 'Knitting - MX') {
      department = 'knitting';
      shift = mapShiftFromGroup(shiftGroup);
      subSection = teamRaw.toLowerCase().includes('technical') ? 'Technical' : 'Operations';
    } else if (deptRaw === 'Raw Material Warehouse - MX') {
      department = 'rmw';
      shift = null;
      subSection = null;
    } else if (deptRaw === 'Finished Goods Warehouse - MX') {
      department = 'fg';
      shift = null;
      subSection = null;
    } else if (deptRaw === 'Quality Assurance (BU) - MX') {
      if (teamRaw === 'Quality Assurance - Knitting - MX') {
        department = 'knitting_quality';
        shift = mapShiftFromGroup(shiftGroup);
        subSection = null;
      } else if (teamRaw === 'Quality Assurance - Post Knitting - MX' || teamRaw === 'Quality Assurance - MX') {
        department = 'sewing_quality';
        shift = 'General';
        subSection = null;
      } else {
        stats.skippedOtherDept++;
        continue;
      }
    } else {
      stats.skippedOtherDept++;
      continue;
    }

    const role = normalizeAllowedGrade(r['Grade']);
    if (!role) {
      stats.skippedGrade++;
      continue;
    }

    const epf = String(r['Employee No'] ?? r['Person No'] ?? '').trim();
    const firstName = String(r['First Name'] || '').trim();
    const lastName = String(r['Last Name'] || '').trim();
    const callName = String(r['Call Name'] || '').trim();
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || callName || `EMP-${epf}`;

    if (!epf) continue;

    const unitName = getUnitDisplayName(department, shift, subSection);
    members.push({
      epf,
      name: fullName,
      gender: normalizeGender(r['Gender']),
      role,
      department,
      shift,
      sub_section: subSection,
      unitName,
    });

    unitCounts[unitName] = (unitCounts[unitName] || 0) + 1;
    stats.accepted++;
  }

  return { members, unitCounts, stats };
}
