/**
 * 의존성 없는 UTF-8 ⇄ Base64 헬퍼.
 * react-native-ble-plx 는 characteristic 값을 base64 문자열로 주고받으므로
 * JSON payload 를 인코딩/디코딩하는 데 사용한다.
 * (RN 기본 환경엔 Buffer/atob 가 없어 직접 구현)
 */
const CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** UTF-8 문자열 -> base64 */
export function encodeBase64(input: string): string {
  const bytes = utf8ToBytes(input);
  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;

    output += CHARS[b0 >> 2];
    output += CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    output += i + 1 < bytes.length ? CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    output += i + 2 < bytes.length ? CHARS[b2 & 63] : '=';
  }
  return output;
}

/** base64 -> UTF-8 문자열 */
export function decodeBase64(input: string): string {
  const clean = input.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const e0 = CHARS.indexOf(clean[i]);
    const e1 = CHARS.indexOf(clean[i + 1]);
    const e2 = CHARS.indexOf(clean[i + 2]);
    const e3 = CHARS.indexOf(clean[i + 3]);

    const b0 = (e0 << 2) | (e1 >> 4);
    const b1 = ((e1 & 15) << 4) | (e2 >> 2);
    const b2 = ((e2 & 3) << 6) | e3;

    bytes.push(b0);
    if (e2 !== -1 && clean[i + 2] !== undefined) {
      bytes.push(b1);
    }
    if (e3 !== -1 && clean[i + 3] !== undefined) {
      bytes.push(b2);
    }
  }
  return bytesToUtf8(bytes);
}

function utf8ToBytes(str: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff) {
      // surrogate pair
      const hi = code;
      const lo = str.charCodeAt(++i);
      code = 0x10000 + ((hi & 0x3ff) << 10) + (lo & 0x3ff);
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return bytes;
}

function bytesToUtf8(bytes: number[]): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++];
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if (b0 >= 0xf0) {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const cp =
        ((b0 & 0x07) << 18) |
        ((b1 & 0x3f) << 12) |
        ((b2 & 0x3f) << 6) |
        (b3 & 0x3f);
      const off = cp - 0x10000;
      out += String.fromCharCode(0xd800 + (off >> 10), 0xdc00 + (off & 0x3ff));
    } else if (b0 >= 0xe0) {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      out += String.fromCharCode(
        ((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f),
      );
    } else {
      const b1 = bytes[i++];
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    }
  }
  return out;
}
