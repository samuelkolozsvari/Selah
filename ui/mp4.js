// Minimal MP4 writer: one H.264 track. samples: [{data: Uint8Array, key: bool, pts: frame index}] in decode order.
function muxMp4({ w, h, fps, avcC, samples, color }) {
  const u8 = (...a) => new Uint8Array(a);
  const u16 = n => u8(n >> 8 & 255, n & 255), u32 = n => u8(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255);
  const str = s => Uint8Array.from(s, c => c.charCodeAt(0)), zero = n => new Uint8Array(n);
  const cat = parts => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
  const list = (rows) => { const v = new DataView(new ArrayBuffer(rows.length * 4)); rows.forEach((n, i) => v.setUint32(i * 4, n)); return new Uint8Array(v.buffer); };
  const box = (type, ...parts) => { const b = cat(parts); return cat([u32(b.length + 8), str(type), b]); };
  const matrix = cat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
  const TICK = 256, scale = fps * TICK, n = samples.length, total = n * TICK;
  // Encoders may reorder frames; shift so composition offsets are never negative and undo it in the edit list.
  const offs = samples.map((s, i) => s.pts - i), shift = Math.max(0, -Math.min(0, ...offs.slice(0, 64)));
  const reorder = offs.some(o => o), keys = samples.flatMap((s, i) => s.key ? [i + 1] : []);

  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
  const colr = color ? [box('colr', str('nclx'), u16(color.p), u16(color.t), u16(color.m), u8(color.full ? 128 : 0))] : [];
  const avc1 = box('avc1', zero(6), u16(1), zero(16), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), u16(0xffff), box('avcC', avcC), ...colr);
  const moov = base => {
    let at = base; const offsets = samples.map(s => { const o = at; at += s.data.length; return o; });
    const stbl = box('stbl',
      box('stsd', u32(0), u32(1), avc1),
      box('stts', u32(0), u32(1), u32(n), u32(TICK)),
      ...(keys.length < n ? [box('stss', u32(0), u32(keys.length), list(keys))] : []),
      ...(reorder ? [box('ctts', u32(0), u32(n), list(offs.flatMap(o => [1, (o + shift) * TICK])))] : []),
      box('stsc', u32(0), u32(1), u32(1), u32(1), u32(1)),
      box('stsz', u32(0), u32(0), u32(n), list(samples.map(s => s.data.length))),
      // shortcut: 32-bit offsets, files over 4 GB need co64
      box('stco', u32(0), u32(n), list(offsets)));
    return box('moov',
      box('mvhd', u32(0), u32(0), u32(0), u32(scale), u32(total), u32(0x10000), u16(0x100), zero(10), matrix, zero(24), u32(2)),
      box('trak',
        box('tkhd', u32(3), u32(0), u32(0), u32(1), u32(0), u32(total), zero(16), matrix, u32(w * 65536), u32(h * 65536)),
        ...(shift ? [box('edts', box('elst', u32(0), u32(1), u32(total), u32(shift * TICK), u32(0x10000)))] : []),
        box('mdia',
          box('mdhd', u32(0), u32(0), u32(0), u32(scale), u32(total), u16(0x55c4), u16(0)),
          box('hdlr', u32(0), u32(0), str('vide'), zero(12), str('Video\0')),
          box('minf', box('vmhd', u32(1), zero(8)), box('dinf', box('dref', u32(0), u32(1), box('url ', u32(1)))), stbl))));
  };
  const size = samples.reduce((a, s) => a + s.data.length, 0);
  if (size > 4e9) throw new Error('Video is over 4 GB. Use a shorter loop or lower quality.');
  const head = ftyp.length + moov(0).length + 8;
  return new Blob([ftyp, moov(head), u32(size + 8), str('mdat'), ...samples.map(s => s.data)], { type: 'video/mp4' });
}
