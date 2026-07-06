// 内联轻量二维码生成器（纯JS，零依赖，基于QR Code Model 2）
// 精简版，仅支持 byte mode, 纠错等级 M
const QRCode = (function() {
  const VERSION_CAP = [17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644, 718, 792, 858];
  const EC_CODEWORDS = [10, 16, 26, 36, 48, 64, 72, 88, 110, 130, 150, 176, 198, 216, 240, 280, 308, 338, 364, 416];

  const GF_EXP = new Array(512);
  const GF_LOG = new Array(256);
  (function() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsEncode(data, ecLen) {
    const gen = new Array(ecLen + 1).fill(0);
    gen[0] = 1;
    for (let i = 0; i < ecLen; i++) {
      for (let j = ecLen; j > 0; j--) {
        gen[j] = gen[j - 1] ^ gfMul(gen[j], GF_EXP[i]);
      }
      gen[0] = gfMul(gen[0], GF_EXP[i]);
    }

    const result = new Array(ecLen).fill(0);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ result[0];
      result.shift();
      result.push(0);
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          result[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return result;
  }

  function getVersion(text) {
    const len = text.length;
    for (let v = 0; v < VERSION_CAP.length; v++) {
      if (len <= VERSION_CAP[v]) return v + 1;
    }
    return -1;
  }

  function generate(text) {
    const version = getVersion(text);
    if (version < 1) return null;

    const size = version * 4 + 17;
    const matrix = [];
    const reserved = [];
    for (let i = 0; i < size; i++) {
      matrix.push(new Array(size).fill(null));
      reserved.push(new Array(size).fill(false));
    }

    function placeFinder(r, c) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          let val;
          if (dr === 0 || dr === 6) val = true;
          else if (dc === 0 || dc === 6) val = true;
          else if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) val = true;
          else val = false;
          matrix[rr][cc] = val;
          reserved[rr][cc] = true;
        }
      }
    }
    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    if (version >= 2) {
      const alignPos = [6];
      const step = Math.ceil((version - 1) / 7) * 2 + 8;
      let pos = size - 7;
      while (pos > step) {
        alignPos.unshift(pos);
        pos -= step;
      }
      alignPos.unshift(6);

      for (let i = 0; i < alignPos.length; i++) {
        for (let j = 0; j < alignPos.length; j++) {
          const r = alignPos[i], c = alignPos[j];
          if (reserved[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const rr = r + dr, cc = c + dc;
              matrix[rr][cc] = (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0));
              reserved[rr][cc] = true;
            }
          }
        }
      }
    }

    for (let i = 8; i < size - 8; i++) {
      if (!reserved[6][i]) { matrix[6][i] = (i % 2 === 0); reserved[6][i] = true; }
      if (!reserved[i][6]) { matrix[i][6] = (i % 2 === 0); reserved[i][6] = true; }
    }

    for (let i = 0; i < 9; i++) {
      if (!reserved[8][i]) reserved[8][i] = true;
      if (!reserved[i][8]) reserved[i][8] = true;
    }
    for (let i = 0; i < 8; i++) {
      if (!reserved[8][size - 1 - i]) reserved[8][size - 1 - i] = true;
      if (!reserved[size - 1 - i][8]) reserved[size - 1 - i][8] = true;
    }

    const dataBits = [];
    dataBits.push(0, 1, 0, 0);
    const charCount = text.length;
    for (let i = 7; i >= 0; i--) dataBits.push((charCount >> i) & 1);
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      for (let j = 7; j >= 0; j--) dataBits.push((code >> j) & 1);
    }

    const totalDataCodewords = (VERSION_CAP[version - 1] + EC_CODEWORDS[version - 1]);
    const totalBits = totalDataCodewords * 8;

    while (dataBits.length < totalBits) {
      dataBits.push(1, 1, 1, 0, 1, 1, 0, 0);
    }
    dataBits.length = totalBits;

    const dataCodewords = [];
    for (let i = 0; i < dataBits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) {
        byte = (byte << 1) | (dataBits[i + j] || 0);
      }
      dataCodewords.push(byte);
    }

    const ecLen = EC_CODEWORDS[version - 1];
    const ecCodewords = rsEncode(dataCodewords, ecLen);
    const allCodewords = dataCodewords.concat(ecCodewords);

    const bits = [];
    for (let i = 0; i < allCodewords.length; i++) {
      for (let j = 7; j >= 0; j--) {
        bits.push((allCodewords[i] >> j) & 1);
      }
    }

    let bitIndex = 0;
    let upward = true;
    let col = size - 1;
    while (col > 0) {
      if (col === 6) col--;
      for (let i = 0; i < size; i++) {
        const r = upward ? size - 1 - i : i;
        for (let c = 0; c < 2; c++) {
          const cc = col - c;
          if (!reserved[r][cc] && bitIndex < bits.length) {
            matrix[r][cc] = bits[bitIndex] === 1;
            bitIndex++;
          }
        }
      }
      col -= 2;
      upward = !upward;
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (reserved[r][c]) continue;
        if ((r + c) % 2 === 0) {
          matrix[r][c] = !matrix[r][c];
        }
      }
    }

    let formatInfo = 0;
    const formatPoly = formatInfo << 10;
    let remainder = formatPoly;
    for (let i = 14; i >= 10; i--) {
      if ((remainder >> i) & 1) {
        remainder ^= 0b10100110111 << (i - 10);
      }
    }
    const formatBits = ((formatPoly | remainder) ^ 0b101010000010010) & 0x7FFF;

    for (let i = 0; i < 15; i++) {
      const bit = (formatBits >> i) & 1;
      if (i < 6) matrix[8][i] = !!bit;
      else if (i < 9) matrix[8][i + 1] = !!bit;
      else if (i < 15) matrix[14 - i][8] = !!bit;

      if (i < 8) matrix[size - 1 - i][8] = !!bit;
      else matrix[8][size - 15 + i] = !!bit;
    }

    return matrix;
  }

  return { generate };
})();

module.exports = QRCode;
