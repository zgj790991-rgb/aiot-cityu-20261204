/* Compact self-contained QR Code SVG generator (Byte mode, ECC L, Versions 1-10) */
(function (global) {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      for (let j = 0; j < ecLen - 1; j++) res[j] = res[j + 1];
      res[ecLen - 1] = 0;
      for (let j = 0; j < ecLen; j++) res[j] ^= gfMul(gen[j + 1], factor);
    }
    return res;
  }

  // [version, totalCodewords, ecPerBlock, numBlocks, alignmentCenters]
  const VERSIONS = [
    null,
    [1, 26, 7, 1, []],
    [2, 44, 10, 1, [6, 18]],
    [3, 70, 15, 1, [6, 22]],
    [4, 100, 20, 1, [6, 26]],
    [5, 134, 26, 1, [6, 30]],
    [6, 172, 18, 2, [6, 34]],
    [7, 196, 20, 2, [6, 22, 38]],
    [8, 242, 24, 2, [6, 24, 42]],
    [9, 292, 30, 2, [6, 26, 46]],
    [10, 346, 18, 4, [6, 28, 50]],
  ];

  function makeMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    let spec = null;
    for (let v = 1; v < VERSIONS.length; v++) {
      const s = VERSIONS[v];
      const dataCap = s[1] - s[2] * s[3];
      const headerBits = v < 10 ? 12 : 20;
      if (Math.ceil((headerBits + bytes.length * 8) / 8) <= dataCap) {
        spec = s;
        break;
      }
    }
    if (!spec) spec = VERSIONS[VERSIONS.length - 1];

    const [ver, totalCw, ecPerBlock, numBlocks, align] = spec;
    const dataCap = totalCw - ecPerBlock * numBlocks;
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    pushBits(0b0100, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);
    for (let i = 0; i < 4 && bits.length < dataCap * 8; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }
    let pad = 0xec;
    while (data.length < dataCap) {
      data.push(pad);
      pad = pad === 0xec ? 0x11 : 0xec;
    }

    // Split into blocks (versions 1-10 ECC-L have equal or +1 block sizes)
    const shortLen = Math.floor(dataCap / numBlocks);
    const longBlocks = dataCap % numBlocks;
    const shortBlocks = numBlocks - longBlocks;
    const blocks = [];
    const ecs = [];
    let offset = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = shortLen + (b >= shortBlocks ? 1 : 0);
      const slice = data.slice(offset, offset + len);
      offset += len;
      blocks.push(slice);
      ecs.push(rsRemainder(slice, ecPerBlock));
    }

    const codewords = [];
    const maxLen = shortLen + (longBlocks > 0 ? 1 : 0);
    for (let i = 0; i < maxLen; i++) {
      for (let b = 0; b < numBlocks; b++) if (i < blocks[b].length) codewords.push(blocks[b][i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) codewords.push(ecs[b][i]);
    }

    const size = ver * 4 + 17;
    const mod = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const set = (r, c, v) => {
      mod[r][c] = v ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
          set(r, c, dist !== 2 && dist !== 4);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 0; i < size; i++) {
      if (!isFunc[6][i]) set(6, i, i % 2 === 0);
      if (!isFunc[i][6]) set(i, 6, i % 2 === 0);
    }

    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) continue;
        const cr = align[i];
        const cc = align[j];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            set(cr + dr, cc + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    // Reserve format areas
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i++) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
    set(size - 8, 8, 1);

    // Reserve version info if v >= 7
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
      const vbits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (vbits >> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        set(a, b, bit);
        set(b, a, bit);
      }
    }

    // Place data bits (mask 0: (r + c) % 2 === 0)
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            let dark = 0;
            if (bitIdx < totalBits) {
              dark = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            if ((r + c) % 2 === 0) dark ^= 1;
            mod[r][c] = dark;
          }
        }
      }
    }

    // Write format info for ECC L (01) + Mask 0 (000) => 5-bit data = 0b01000
    const fmtData = 0b01000;
    let rem = fmtData;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const fmt = ((fmtData << 10) | rem) ^ 0x5412;

    // Bit 14 -> (8,0)... bit 0 -> (0,8) per ISO/IEC 18004
    const fbit = (idx) => (fmt >> (14 - idx)) & 1;
    // Around top-left finder
    const tlCoords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    for (let i = 0; i < 15; i++) mod[tlCoords[i][0]][tlCoords[i][1]] = fbit(i);
    // Split between bottom-left (bits 0..6 => fbit(14..8) top-to-bottom? No: bottom-up bit 14..8)
    for (let i = 0; i < 7; i++) mod[size - 1 - i][8] = fbit(i);
    for (let i = 0; i < 8; i++) mod[8][size - 8 + i] = fbit(7 + i);

    return mod;
  }

  function toSVG(text) {
    const m = makeMatrix(text);
    const n = m.length;
    const quiet = 4;
    const dim = n + quiet * 2;
    const paths = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (m[r][c]) paths.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="#ffffff"/><path d="${paths.join("")}" fill="#111318"/></svg>`;
  }

  global.MiniQR = { makeMatrix, toSVG };
})(window);
