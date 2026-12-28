import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type Row } from 'write-excel-file/browser';
import { parseStudentCsv, type ParsedStudentRow } from './csv';

export interface ExcelParseResult {
  rows: ParsedStudentRow[];
  skippedCount: number;
  error?: string;
}

function normalizeHeader(cell: unknown): string {
  return String(cell ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function cellToString(cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) return cell.toLocaleDateString('vi-VN');
  return String(cell).trim();
}

export async function parseStudentExcelOrCsvFile(file: File): Promise<ExcelParseResult> {
  const lowerName = file.name.toLowerCase();

  // Handle CSV / TXT files directly
  if (lowerName.endsWith('.csv') || lowerName.endsWith('.txt')) {
    const text = await file.text();
    const rows = parseStudentCsv(text);
    return { rows, skippedCount: 0 };
  }

  // Handle legacy .xls with clear guidance (only .xlsx OpenXML is safely parsed in-browser)
  if (lowerName.endsWith('.xls') && !lowerName.endsWith('.xlsx')) {
    return {
      rows: [],
      skippedCount: 0,
      error:
        'Định dạng .xls cũ không được hỗ trợ trực tiếp vì lý do bảo mật. Vui lòng mở bằng Excel → Save As → chọn "Excel Workbook (.xlsx)" rồi tải lên lại.',
    };
  }

  try {
    const sheetRows = await readSheet(file);
    if (!sheetRows || sheetRows.length === 0) {
      return { rows: [], skippedCount: 0, error: 'File Excel không có dữ liệu.' };
    }

    // Find header row (first non-empty row within top 5 rows)
    let headerRowIdx = 0;
    for (let i = 0; i < Math.min(5, sheetRows.length); i++) {
      const cells = sheetRows[i].map(normalizeHeader);
      if (
        cells.some(
          (c) =>
            c.includes('email') ||
            c.includes('mail') ||
            c.includes('ho ten') ||
            c.includes('ho va ten') ||
            c.includes('mssv')
        )
      ) {
        headerRowIdx = i;
        break;
      }
    }

    const headerCells = sheetRows[headerRowIdx].map(normalizeHeader);
    const hasHeader = headerCells.some(
      (c) =>
        c.includes('email') ||
        c.includes('mail') ||
        c.includes('ho ten') ||
        c.includes('ho va ten') ||
        c.includes('mssv') ||
        c.includes('ma sv')
    );

    let emailIdx = -1;
    let nameIdx = -1;
    let idIdx = -1;
    let classIdx = -1;

    if (hasHeader) {
      const findCol = (keywords: string[]) =>
        headerCells.findIndex((c) => keywords.some((k) => c.includes(k)));
      emailIdx = findCol(['email', 'mail']);
      nameIdx = findCol(['ho va ten', 'ho ten', 'fullname', 'full_name', 'ten sv', 'name']);
      idIdx = findCol(['mssv', 'ma sv', 'ma sinh vien', 'student_id', 'studentid']);
      classIdx = findCol(['lop', 'class']);
    }

    // Fallback: auto-detect email column from data rows if header didn't label it
    const startIdx = hasHeader ? headerRowIdx + 1 : 0;
    if (emailIdx < 0) {
      for (let r = startIdx; r < Math.min(startIdx + 10, sheetRows.length); r++) {
        const idx = sheetRows[r].findIndex((cell) => cellToString(cell).includes('@'));
        if (idx >= 0) {
          emailIdx = idx;
          break;
        }
      }
    }

    if (emailIdx < 0) {
      return {
        rows: [],
        skippedCount: 0,
        error: 'Không tìm thấy cột Email hợp lệ trong file Excel. Vui lòng dùng file mẫu (.xlsx).',
      };
    }

    // Fill missing optional column indices cleanly (skipping STT col 0 if emailIdx >= 1)
    const used = new Set([emailIdx, nameIdx, idIdx, classIdx].filter((x) => x >= 0));
    const maxCols = Math.max(...sheetRows.map((r) => r.length));
    const nextFreeCol = () => {
      for (let c = 0; c < maxCols; c++) {
        if (!used.has(c) && headerCells[c] !== 'stt') {
          used.add(c);
          return c;
        }
      }
      return -1;
    };
    if (nameIdx < 0) nameIdx = nextFreeCol();
    if (idIdx < 0) idIdx = nextFreeCol();
    if (classIdx < 0) classIdx = nextFreeCol();

    const parsed: ParsedStudentRow[] = [];
    let skippedCount = 0;

    for (let r = startIdx; r < sheetRows.length; r++) {
      const row = sheetRows[r];
      const allEmpty = row.every((c) => cellToString(c) === '');
      if (allEmpty) continue;

      const email = cellToString(row[emailIdx]).toLowerCase();
      if (!email || !email.includes('@')) {
        skippedCount++;
        continue;
      }

      const fullName = nameIdx >= 0 ? cellToString(row[nameIdx]) : '';
      const studentId = idIdx >= 0 ? cellToString(row[idIdx]) : '';
      const className = classIdx >= 0 ? cellToString(row[classIdx]) : '';

      parsed.push({
        email,
        fullName: fullName || email.split('@')[0],
        studentId: studentId || email.split('@')[0].toUpperCase(),
        className: className || 'K48',
      });
    }

    if (parsed.length === 0) {
      return {
        rows: [],
        skippedCount,
        error: 'Không đọc được sinh viên nào có địa chỉ email hợp lệ trong file Excel.',
      };
    }

    return { rows: parsed, skippedCount };
  } catch (err) {
    return {
      rows: [],
      skippedCount: 0,
      error: `Không thể đọc file Excel: ${err instanceof Error ? err.message : 'Định dạng tệp không hợp lệ.'}`,
    };
  }
}

export async function downloadSampleStudentExcel(allowedDomain: string): Promise<void> {
  const headerRow: Row = [
    { value: 'STT', fontWeight: 'bold', backgroundColor: '#dbeafe' },
    { value: 'Email', fontWeight: 'bold', backgroundColor: '#dbeafe' },
    { value: 'Họ và tên', fontWeight: 'bold', backgroundColor: '#dbeafe' },
    { value: 'MSSV', fontWeight: 'bold', backgroundColor: '#dbeafe' },
    { value: 'Lớp', fontWeight: 'bold', backgroundColor: '#dbeafe' },
  ];

  const sampleRows: Row[] = [
    [
      { value: 1, type: Number },
      { value: `sv001@${allowedDomain}`, type: String },
      { value: 'Nguyễn Văn An', type: String },
      { value: '2253010001', type: String },
      { value: 'KTYS K48', type: String },
    ],
    [
      { value: 2, type: Number },
      { value: `sv002@${allowedDomain}`, type: String },
      { value: 'Trần Thị Bình', type: String },
      { value: '2253010002', type: String },
      { value: 'KTYS K48', type: String },
    ],
    [
      { value: 3, type: Number },
      { value: `sv003@${allowedDomain}`, type: String },
      { value: 'Lê Minh Châu', type: String },
      { value: '2253010003', type: String },
      { value: 'KTYS K48', type: String },
    ],
  ];

  await writeXlsxFile([headerRow, ...sampleRows], {
    sheet: 'DanhSachSinhVien',
    columns: [
      { width: 8 },
      { width: 32 },
      { width: 24 },
      { width: 16 },
      { width: 14 },
    ],
  }).toFile('Mau_Danh_sach_Sinh_vien.xlsx');
}
