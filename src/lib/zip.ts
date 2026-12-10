// A .zip made in the browser (EX-19) by fflate (MIT): every file stored as it is (no compression), which is what the
// media in it (JPEG, PNG, WAV, video) needs anyway. fflate is fetched only when a zip is made.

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
