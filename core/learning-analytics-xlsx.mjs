import { zipTextFiles } from './zip-text-files.mjs';

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const SPREADSHEET = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const DOCUMENT_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const WORKBOOK_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml';
const SHEET_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml';
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

function spreadsheetText(value) {
  // SpreadsheetML reserves _xNNNN_ sequences and uses them for controls XML cannot carry.
  return value.replace(/_x[0-9a-f]{4}_|[\u0000-\u0008\u000b-\u000d\u000e-\u001f\ud800-\udfff\ufffe\uffff]/giu, match => {
    if (match.length > 1) return '_x005F_' + match.slice(1);
    return '_x' + match.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') + '_';
  }).replace(/[&<>"']/g, match => ENTITIES[match]);
}

function columnName(index) {
  let name = '';
  for (let column = index + 1; column > 0; column = Math.floor((column - 1) / 26)) {
    name = String.fromCharCode(65 + (column - 1) % 26) + name;
  }
  return name;
}

function cellXml(value, column, row) {
  if (value === null || value === undefined) return '';
  const address = columnName(column) + row;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<c r="${address}"><v>${value}</v></c>`;
  }
  if (typeof value !== 'string') throw new TypeError('XLSX_CELL_TYPE');
  if (value.length > 32767) throw new RangeError('XLSX_CELL_LENGTH');
  return `<c r="${address}" t="inlineStr"><is><t xml:space="preserve">${spreadsheetText(value)}</t></is></c>`;
}

function worksheetXml(rows) {
  if (!Array.isArray(rows) || rows.length > 1048576) throw new RangeError('XLSX_ROW_LIMIT');
  const sheet = rows.map((row, index) => {
    if (!Array.isArray(row) || row.length > 16384) throw new RangeError('XLSX_COLUMN_LIMIT');
    const rowNumber = index + 1;
    const cells = row.map((value, column) => cellXml(value, column, rowNumber)).join('');
    return `<row r="${rowNumber}">${cells}</row>`;
  }).join('');
  return `${XML}<worksheet xmlns="${SPREADSHEET}"><sheetData>${sheet}</sheetData></worksheet>`;
}

export function createLearningWorkbook(sheets) {
  if (!Array.isArray(sheets) || !sheets.length || sheets.length > 65531) {
    throw new RangeError('XLSX_SHEET_LIMIT');
  }
  const files = {};
  const names = new Set();
  const workbookSheets = [];
  const workbookRelations = [];
  const sheetTypes = [];

  for (const [index, sheet] of sheets.entries()) {
    const { name, rows } = sheet;
    if (typeof name !== 'string' || !name.trim() || name.length > 31 ||
        /[\u0000-\u001f\\/:?*[\]]|^'|'$/.test(name) || names.has(name.toUpperCase())) {
      throw new TypeError('XLSX_SHEET_NAME');
    }
    names.add(name.toUpperCase());
    const number = index + 1;
    const target = `worksheets/sheet${number}.xml`;
    const id = `rId${number}`;
    files[`xl/${target}`] = worksheetXml(rows);
    workbookSheets.push(`<sheet name="${spreadsheetText(name)}" sheetId="${number}" r:id="${id}"/>`);
    workbookRelations.push(`<Relationship Id="${id}" Type="${DOCUMENT_REL}/worksheet" Target="${target}"/>`);
    sheetTypes.push(`<Override PartName="/xl/${target}" ContentType="${SHEET_TYPE}"/>`);
  }

  files['[Content_Types].xml'] = [
    XML, `<Types xmlns="${PACKAGE}/content-types">`,
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    `<Override PartName="/xl/workbook.xml" ContentType="${WORKBOOK_TYPE}"/>`,
    ...sheetTypes, '</Types>'
  ].join('');
  files['_rels/.rels'] = `${XML}<Relationships xmlns="${PACKAGE}/relationships">` +
    `<Relationship Id="rId1" Type="${DOCUMENT_REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  files['xl/workbook.xml'] = `${XML}<workbook xmlns="${SPREADSHEET}" xmlns:r="${DOCUMENT_REL}">` +
    `<sheets>${workbookSheets.join('')}</sheets></workbook>`;
  files['xl/_rels/workbook.xml.rels'] = `${XML}<Relationships xmlns="${PACKAGE}/relationships">` +
    workbookRelations.join('') + '</Relationships>';
  return zipTextFiles(files);
}
