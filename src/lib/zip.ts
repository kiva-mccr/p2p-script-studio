// A .zip made in the browser (EX-19) by fflate (MIT): every file stored as it is (no compression), which is what the
// media in it (JPEG, PNG, WAV, video) needs anyway. fflate is fetched only when a zip is made. And a zip read in place
// (`zipList`, `zipPart`): only its list of files and the one part wanted are read, never the whole file.

export type ZipEntry = { name: string; data: Uint8Array };

export async function zip(entries: ZipEntry[]): Promise<Blob> {
  const { Zip, ZipPassThrough } = await import('fflate');
  return new Promise((resolve, reject) => {
    // The pieces are the files' own bytes between fflate's headers: nothing is copied before the Blob.
    const parts: Uint8Array<ArrayBuffer>[] = [];
    const out = new Zip((err, chunk, final) => {
      if (err) return reject(err);
      parts.push(chunk as Uint8Array<ArrayBuffer>);
      if (final) resolve(new Blob(parts, { type: 'application/zip' }));
    });
    for (const { name, data } of entries) {
      const file = new ZipPassThrough(name);
      out.add(file);
      file.push(data, true);
    }
    out.end();
  });
}

/** A file in a zip: how it is packed (0 stored, 8 deflated), its packed size, and where its local header starts. */
export type ZipListed = { name: string; method: number; packed: number; local: number };

/** The files in a zip, read from its central directory (the last bytes of the file): nothing else is read. No zip64. */
export async function zipList(zip: Blob): Promise<ZipListed[]> {
  const tailSize = Math.min(zip.size, 22 + 65535);
  const tail = new DataView(await zip.slice(zip.size - tailSize).arrayBuffer());
  let end = tailSize - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("it isn't a zip");
  const count = tail.getUint16(end + 10, true);
  const dirSize = tail.getUint32(end + 12, true);
  const dirAt = tail.getUint32(end + 16, true);
  const dir = new DataView(await zip.slice(dirAt, dirAt + dirSize).arrayBuffer());
  const listed: ZipListed[] = [];
  for (let i = 0, at = 0; i < count; i++) {
    if (dir.getUint32(at, true) !== 0x02014b50) throw new Error("its list of files can't be read");
    const nameLength = dir.getUint16(at + 28, true);
    listed.push({
      name: new TextDecoder().decode(new Uint8Array(dir.buffer, at + 46, nameLength)),
      method: dir.getUint16(at + 10, true),
      packed: dir.getUint32(at + 20, true),
      local: dir.getUint32(at + 42, true),
    });
    at += 46 + nameLength + dir.getUint16(at + 30, true) + dir.getUint16(at + 32, true);
  }
  return listed;
}

/** Where a listed file's own bytes start: after its local header, whose name and extra field can differ in length
 * from the central directory's. */
export async function zipDataAt(zip: Blob, entry: ZipListed): Promise<number> {
  const head = new DataView(await zip.slice(entry.local, entry.local + 30).arrayBuffer());
  return entry.local + 30 + head.getUint16(26, true) + head.getUint16(28, true);
}

/** The first of `names` found in a zip, unpacked (stored or deflated): only its own bytes are read. null when none is. */
export async function zipPart(zip: Blob, names: string[]): Promise<Uint8Array | null> {
  const listed = await zipList(zip);
  const entry = names.map((n) => listed.find((e) => e.name === n)).find(Boolean);
  if (!entry || (entry.method !== 0 && entry.method !== 8)) return null;
  const at = await zipDataAt(zip, entry);
  const bytes = new Uint8Array(await zip.slice(at, at + entry.packed).arrayBuffer());
  return entry.method === 0 ? bytes : (await import('fflate')).inflateSync(bytes);
}
