const encoder = new TextEncoder();
const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  for (let bit = 0; bit < 8; bit++) {
    byte = byte & 1 ? 0xedb88320 ^ (byte >>> 1) : byte >>> 1;
  }
  return byte >>> 0;
});

function crc32(bytes) {
  let checksum = 0xffffffff;
  for (const byte of bytes) checksum = crcTable[(checksum ^ byte) & 255] ^ (checksum >>> 8);
  return (checksum ^ 0xffffffff) >>> 0;
}

function joinBytes(chunks) {
  const result = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0));
  let position = 0;
  for (const chunk of chunks) {
    result.set(chunk, position);
    position += chunk.length;
  }
  return result;
}

export function zipTextFiles(files) {
  const entries = Object.entries(files).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  if (entries.length > 0xffff) throw new RangeError('ZIP_ENTRY_LIMIT');
  const local = [];
  const central = [];
  let offset = 0;

  for (const [name, text] of entries) {
    const file = encoder.encode(name);
    const data = encoder.encode(text);
    const checksum = crc32(data);
    if (file.length > 0xffff || offset + 30 + file.length + data.length > 0xffffffff) {
      throw new RangeError('ZIP_SIZE_LIMIT');
    }

    const header = new Uint8Array(30);
    const localView = new DataView(header.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x800, true);
    localView.setUint16(12, 33, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, data.length, true);
    localView.setUint32(22, data.length, true);
    localView.setUint16(26, file.length, true);
    local.push(header, file, data);

    const directory = new Uint8Array(46);
    const directoryView = new DataView(directory.buffer);
    directoryView.setUint32(0, 0x02014b50, true);
    directoryView.setUint16(4, 20, true);
    directoryView.setUint16(6, 20, true);
    directoryView.setUint16(8, 0x800, true);
    directoryView.setUint16(14, 33, true);
    directoryView.setUint32(16, checksum, true);
    directoryView.setUint32(20, data.length, true);
    directoryView.setUint32(24, data.length, true);
    directoryView.setUint16(28, file.length, true);
    directoryView.setUint32(42, offset, true);
    central.push(directory, file);
    offset += header.length + file.length + data.length;
  }

  const directory = joinBytes(central);
  const footer = new Uint8Array(22);
  const footerView = new DataView(footer.buffer);
  footerView.setUint32(0, 0x06054b50, true);
  footerView.setUint16(8, entries.length, true);
  footerView.setUint16(10, entries.length, true);
  footerView.setUint32(12, directory.length, true);
  footerView.setUint32(16, offset, true);
  return joinBytes([...local, directory, footer]);
}
