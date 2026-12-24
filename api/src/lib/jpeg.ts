// JPEG se woh hisse nikalta hai jin mein jagah (GPS), phone ka naam waghera hota hai: APP1 (EXIF, XMP) aur APP13 (IPTC).
// Browser wali photo mein yeh pehle hi nahi hote. Yeh un ke liye hai jo seedha API par bhejein.
// JPEG na ho to null.
export function cleanJpeg(input: Buffer): Buffer | null {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) return null;
  const keep = [input.subarray(0, 2)];
  let at = 2;
  while (at + 4 <= input.length) {
    if (input[at] !== 0xff) return null;
    const marker = input[at + 1];
    if (marker === 0xff) { at += 1; continue; } // fill byte
    if (marker === 0xda) return Buffer.concat([...keep, input.subarray(at)]); // yahan se tasveer shuru
    const end = at + 2 + input.readUInt16BE(at + 2);
    if (end > input.length || end < at + 4) return null;
    if (marker !== 0xe1 && marker !== 0xed) keep.push(input.subarray(at, end));
    at = end;
  }
  return null; // tasveer ka hissa mila hi nahi
}
