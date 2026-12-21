// UTF-8 BOM CSV export and parsing helpers (opens cleanly in Microsoft Excel with Vietnamese accents)

export function escapeCsvCell(val: string | number | null | undefined): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface ParsedStudentRow {
  email: string;
  fullName: string;
  studentId: string;
  className: string;
}

export function parseStudentCsv(text: string): ParsedStudentRow[] {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  // Detect delimiter (comma or semicolon or tab)
  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') ? ';' : firstLine.includes('\t') ? '\t' : ',';

  const splitLine = (line: string) => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const firstCells = splitLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.some((c) => c.includes('email') || c.includes('mail') || c.includes('họ tên') || c.includes('mssv'));

  const startIdx = hasHeader ? 1 : 0;
  let emailIdx = 0;
  let nameIdx = 1;
  let idIdx = 2;
  let classIdx = 3;

  if (hasHeader) {
    const findCol = (keywords: string[], fallback: number) => {
      const idx = firstCells.findIndex((c) => keywords.some((k) => c.includes(k)));
      return idx >= 0 ? idx : fallback;
    };
    emailIdx = findCol(['email', 'mail'], 0);
    nameIdx = findCol(['full_name', 'fullname', 'họ tên', 'ho ten', 'name', 'tên'], 1);
    idIdx = findCol(['student_id', 'studentid', 'mssv', 'mã sv', 'ma sv'], 2);
    classIdx = findCol(['class', 'lớp', 'lop'], 3);
  }

  const results: ParsedStudentRow[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const email = (cols[emailIdx] || '').toLowerCase().trim();
    if (!email || !email.includes('@')) continue;
    results.push({
      email,
      fullName: cols[nameIdx] || email.split('@')[0],
      studentId: cols[idIdx] || email.split('@')[0].toUpperCase(),
      className: cols[classIdx] || 'Kỹ thuật Y sinh',
    });
  }
  return results;
}
