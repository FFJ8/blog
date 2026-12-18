// RFC 1951: 74 header bits + 316 seven-bit lengths + literal and EOB.
const bits = 2316;
function payload(n, k) {
  if (!n) return 2;
  const rest = n - k;
  return (
    Math.ceil((bits * k + (rest ? 3 : 0)) / 8) +
    rest +
    5 * Math.ceil(rest / 65535) - (rest ? 1 : 0)
  );
}
export function plan(files, ratio) {
  let size = 22,
    raw = 0;
  const entries = files.map((file) => {
    const name = new TextEncoder().encode(file.name),
      n = file.size;
    const overhead = 76 + 2 * name.length;
    const target = (n * ratio) / 100 - overhead - 22 / files.length;
    let k = Math.min(
      n,
      Math.max(
        0,
        Math.round((target - n - 5 * Math.ceil(n / 65535)) / (bits / 8 - 1)),
      ),
    );
    if (ratio === 28950) k = n;
    const length = payload(n, k);
    raw += n;
    size += length + overhead;
    return { file, name, k, length };
  });
  return { entries, size, raw };
}
function reverse(x, width) {
  let y = 0;
  while (width--) {
    y = y * 2 + (x & 1);
    x >>>= 1;
  }
  return y;
}
// Complete the literal tree with 29 unused length symbols, all shorter
// than the 257 15-bit codes. One unit represents two depth-15 leaves.
// 32768 - 257 is odd, so one additional depth-15 code is necessary.
function lengths() {
  const tail = [15];
  for (let i = 1; i < 15; i++) if (32510 & (1 << (15 - i))) tail.push(i);
  while (tail.length < 29) {
    const i = tail.indexOf(Math.min(...tail));
    tail.splice(i, 1, tail[i] + 1, tail[i] + 1);
  }
  return [
    ...Array(257).fill(15),
    ...tail,
    2,
    2,
    ...Array(4).fill(4),
    ...Array(8).fill(6),
    ...Array(16).fill(7),
  ];
}
const crcTable = Uint32Array.from({ length: 256 }, (_, x) => {
  for (let i = 0; i < 8; i++) x = (x >>> 1) ^ (x & 1 ? 0xedb88320 : 0);
  return x;
});
export async function zip({ entries, size, raw }, progress) {
  const out = new Uint8Array(size),
    view = new DataView(out.buffer);
  let p = 0,
    shift = 0,
    done = 0;
  function word(x) {
    view.setUint16(p, x, true);
    p += 2;
  }
  function long(x) {
    view.setUint32(p, x, true);
    p += 4;
  }
  function copy(b) {
    out.set(b, p);
    p += b.length;
  }
  function put(x, n) {
    const v = x << shift;
    out[p] |= v;
    if (n + shift > 8) out[p + 1] = v >>> 8;
    if (n + shift > 16) out[p + 2] = v >>> 16;
    shift += n;
    p += shift >> 3;
    shift &= 7;
  }
  const lens = lengths();
  function block(byte, last) {
    put(last ? 5 : 4, 3);
    put(29, 5);
    put(29, 5);
    put(15, 4);
    // Code length alphabet order starts with 16,17,18 then all other symbols.
    for (let i = 0; i < 19; i++) put(i < 3 ? i + 1 : 7, 3);
    for (const len of lens) put(reverse(112 + len, 7), 7);
    put(reverse(32510 + byte, 15), 15);
    put(reverse(32510 + 256, 15), 15);
  }
  function common(e) {
    word(20);
    word(0x800);
    word(8);
    word(0);
    word(33);
    long(e.crc);
    long(e.length);
    long(e.file.size);
    word(e.name.length);
    word(0);
  }
  for (const e of entries) {
    e.offset = p;
    long(0x04034b50);
    common(e);
    copy(e.name);
    let crc = -1;
    for (let i = 0; i < e.file.size;) {
      const packed = i < e.k;
      const end = Math.min(i + 65535, packed ? e.k : e.file.size);
      const bytes = new Uint8Array(await e.file.slice(i, end).arrayBuffer());
      if (!packed) {
        put(end === e.file.size ? 1 : 0, 3);
        if (shift) {
          p++;
          shift = 0;
        }
        word(bytes.length);
        word(~bytes.length);
        copy(bytes);
      }
      for (const b of bytes) {
        crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 255];
        if (packed) block(b, i === e.file.size - 1);
        i++;
      }
      done += bytes.length;
      progress(done / raw);
    }
    if (!e.file.size) {
      put(3, 10);
    }
    if (shift) {
      p++;
      shift = 0;
    }
    e.crc = ~crc;
    view.setUint32(e.offset + 14, e.crc, true);
  }
  const start = p;
  for (const e of entries) {
    long(0x02014b50);
    word(20);
    common(e);
    word(0);
    word(0);
    word(0);
    long(0);
    long(e.offset);
    copy(e.name);
  }
  const len = p - start;
  long(0x06054b50);
  long(0);
  word(entries.length);
  word(entries.length);
  long(len);
  long(start);
  word(0);
  if (p !== size) throw Error("ZIP 大小校验失败");
  return out;
}
if (typeof self !== "undefined" && typeof document === "undefined") {
  self.onmessage = async ({ data }) => {
    try {
      const bytes = await zip(data, (f) => postMessage(Math.floor(100 * f)));
      postMessage(bytes, [bytes.buffer]);
    } catch (e) {
      postMessage(e.message);
    }
  };
}
