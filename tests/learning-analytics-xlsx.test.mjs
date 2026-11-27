import assert from 'node:assert/strict';
import test from 'node:test';
import { createLearningWorkbook } from '../core/learning-analytics-xlsx.mjs';

function readStoredEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const entries = {};
  let offset = 0;
  while (view.getUint32(offset, true) === 0x04034b50) {
    assert.equal(view.getUint16(offset + 8, true), 0);
    const nameAt = offset + 30;
    const nameEnd = nameAt + view.getUint16(offset + 26, true);
    const dataAt = nameEnd + view.getUint16(offset + 28, true);
    const dataEnd = dataAt + view.getUint32(offset + 18, true);
    entries[decoder.decode(bytes.subarray(nameAt, nameEnd))] = decoder.decode(bytes.subarray(dataAt, dataEnd));
    offset = dataEnd;
  }
  assert.equal(view.getUint32(offset, true), 0x02014b50);
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(bytes.length - 12, true), Object.keys(entries).length);
  return entries;
}

test('Учебная выгрузка XLSX сохраняет UTF-8, типы ячеек и несколько листов', () => {
  const entries = readStoredEntries(createLearningWorkbook([
    { name: 'Участники & группы', rows: [['Код', 'Баллы', 'Пропуск', 'Ввод'], ['П-01', 0, null, '=1+2'], ['', -2.5, null, ' <&> ']] },
    { name: 'Отчёт', rows: [[...Array(26).fill(null), '🧪 _x0041_']] }
  ]));
  assert.equal(Object.keys(entries).length, 6);
  assert.match(entries['[Content_Types].xml'], /PartName="\/xl\/worksheets\/sheet2\.xml"/);
  assert.match(entries['_rels/.rels'], /Target="xl\/workbook\.xml"/);
  assert.match(entries['xl/workbook.xml'], /name="Участники &amp; группы" sheetId="1" r:id="rId1"/);
  assert.match(entries['xl/workbook.xml'], /name="Отчёт" sheetId="2" r:id="rId2"/);
  assert.match(entries['xl/_rels/workbook.xml.rels'], /Id="rId2" Type="[^"]+\/worksheet" Target="worksheets\/sheet2\.xml"/);

  const first = entries['xl/worksheets/sheet1.xml'];
  assert.match(first, /r="A2" t="inlineStr"><is><t xml:space="preserve">П-01<\/t>/);
  assert.match(first, /<c r="B2"><v>0<\/v><\/c>/);
  assert.doesNotMatch(first, /r="C2"/);
  assert.match(first, /r="D2" t="inlineStr"><is><t xml:space="preserve">=1\+2<\/t>/);
  assert.match(first, /r="A3" t="inlineStr"><is><t xml:space="preserve"><\/t>/);
  assert.match(first, /<c r="B3"><v>-2\.5<\/v><\/c>/);
  assert.match(first, / &lt;&amp;&gt; /);
  assert.doesNotMatch(first, /<f(?:\s|>)/);
  assert.match(entries['xl/worksheets/sheet2.xml'], /r="AA1" t="inlineStr"><is><t xml:space="preserve">🧪 _x005F_x0041_<\/t>/);
});
