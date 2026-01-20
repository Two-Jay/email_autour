import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import fs from 'fs';
import path from 'path';

interface ImportResult {
  data: Record<string, string>[];
  columns: string[];
  rowCount: number;
}

class FileService {
  // 인코딩 감지 (간단한 구현)
  private detectEncoding(buffer: Buffer): 'utf-8' | 'euc-kr' {
    // BOM 확인
    if (buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
      return 'utf-8';
    }

    // 간단한 휴리스틱: 한글 EUC-KR 범위 확인
    let eucKrCount = 0;
    let utf8Count = 0;

    for (let i = 0; i < Math.min(buffer.length, 1000); i++) {
      const byte = buffer[i];
      if (byte >= 0x80) {
        if (i + 1 < buffer.length) {
          const nextByte = buffer[i + 1];
          // EUC-KR 한글 범위
          if (byte >= 0xb0 && byte <= 0xc8 && nextByte >= 0xa1 && nextByte <= 0xfe) {
            eucKrCount++;
          }
          // UTF-8 한글 범위
          if (byte >= 0xea && byte <= 0xed) {
            utf8Count++;
          }
        }
      }
    }

    return eucKrCount > utf8Count ? 'euc-kr' : 'utf-8';
  }

  // Excel 파일 가져오기
  async importExcel(filePath: string, encoding?: 'utf-8' | 'euc-kr' | 'auto'): Promise<ImportResult> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('워크시트를 찾을 수 없습니다.');
    }

    const data: Record<string, string>[] = [];
    const columns: string[] = [];

    // 첫 행은 헤더
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      columns[colNumber - 1] = String(cell.value || `Column${colNumber}`);
    });

    // 데이터 행
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const rowData: Record<string, string> = {};
      let hasData = false;

      row.eachCell((cell, colNumber) => {
        const columnName = columns[colNumber - 1];
        if (columnName) {
          const value = cell.value;
          rowData[columnName] = value !== null && value !== undefined ? String(value) : '';
          if (value) hasData = true;
        }
      });

      // 빈 행 건너뛰기
      if (hasData) {
        // 모든 컬럼에 대해 빈 값 채우기
        for (const col of columns) {
          if (!(col in rowData)) {
            rowData[col] = '';
          }
        }
        data.push(rowData);
      }
    }

    return { data, columns, rowCount: data.length };
  }

  // CSV 파일 가져오기
  async importCsv(filePath: string, encoding?: 'utf-8' | 'euc-kr' | 'auto'): Promise<ImportResult> {
    const buffer = fs.readFileSync(filePath);

    // 인코딩 결정
    let detectedEncoding: 'utf-8' | 'euc-kr' = 'utf-8';
    if (encoding === 'auto' || !encoding) {
      detectedEncoding = this.detectEncoding(buffer);
    } else {
      detectedEncoding = encoding;
    }

    // 인코딩에 따라 문자열로 변환
    let content: string;
    if (detectedEncoding === 'euc-kr') {
      const decoder = new TextDecoder('euc-kr');
      content = decoder.decode(buffer);
    } else {
      content = buffer.toString('utf-8');
    }

    return new Promise((resolve, reject) => {
      Papa.parse(content, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const data = results.data as Record<string, string>[];
          const columns = results.meta.fields || [];
          resolve({ data, columns, rowCount: data.length });
        },
        error: (error: Error) => {
          reject(error);
        },
      });
    });
  }

  // CSV 파일 내보내기
  async exportCsv(data: Record<string, unknown>[], filePath: string): Promise<void> {
    if (data.length === 0) {
      throw new Error('내보낼 데이터가 없습니다.');
    }

    const csv = Papa.unparse(data, {
      header: true,
    });

    // BOM 추가 (Excel에서 UTF-8 인식을 위해)
    const bom = '\uFEFF';
    fs.writeFileSync(filePath, bom + csv, 'utf-8');
  }

  // 파일 정보 가져오기
  getFileInfo(filePath: string): { name: string; size: number; extension: string } {
    const stats = fs.statSync(filePath);
    return {
      name: path.basename(filePath),
      size: stats.size,
      extension: path.extname(filePath).toLowerCase(),
    };
  }

  // 파일 읽기
  readFile(filePath: string): Buffer {
    return fs.readFileSync(filePath);
  }

  // 파일 존재 확인
  fileExists(filePath: string): boolean {
    return fs.existsSync(filePath);
  }
}

export const fileService = new FileService();
