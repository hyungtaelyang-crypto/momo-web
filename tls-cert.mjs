import { generateKeyPairSync, randomBytes, sign, X509Certificate } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';

function derLen(n) {
  if (n < 0x80) return Buffer.from([n]);
  const bytes = [];
  let v = n;
  while (v > 0) { bytes.unshift(v & 0xff); v >>= 8; }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}
function derWrap(tag, content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.concat(content);
  return Buffer.concat([Buffer.from([tag]), derLen(buf.length), buf]);
}
function derInt(bufOrNum) {
  let b;
  if (typeof bufOrNum === 'number') {
    if (bufOrNum === 0) b = Buffer.from([0]);
    else {
      const a = []; let v = bufOrNum;
      while (v > 0) { a.unshift(v & 0xff); v >>= 8; }
      b = Buffer.from(a);
    }
  } else {
    b = Buffer.from(bufOrNum);
  }
  while (b.length > 1 && b[0] === 0 && (b[1] & 0x80) === 0) b = b.subarray(1);
  if (b[0] & 0x80) b = Buffer.concat([Buffer.from([0]), b]);
  return derWrap(0x02, b);
}
function derOid(str) {
  const parts = str.split('.').map(Number);
  const out = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    let v = parts[i];
    const tmp = [v & 0x7f];
    while (v >= 0x80) { v >>= 7; tmp.unshift((v & 0x7f) | 0x80); }
    out.push(...tmp);
  }
  return derWrap(0x06, Buffer.from(out));
}
function derUtcTime(date) {
  const p = (n) => String(n).padStart(2, '0');
  const s = p(date.getUTCFullYear() % 100) + p(date.getUTCMonth() + 1) + p(date.getUTCDate()) +
            p(date.getUTCHours()) + p(date.getUTCMinutes()) + p(date.getUTCSeconds()) + 'Z';
  return derWrap(0x17, Buffer.from(s, 'ascii'));
}
function derSeq(items) { return derWrap(0x30, items); }
function derSet(items) { return derWrap(0x31, items); }
function derOctet(buf) { return derWrap(0x04, buf); }
function derBitString(buf, unused = 0) { return derWrap(0x03, Buffer.concat([Buffer.from([unused]), buf])); }

export function getLanIPv4List() {
  const nets = networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const info of list || []) {
      if (info.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.')) {
        ips.push(info.address);
      }
    }
  }
  return [...new Set(ips)];
}

function createSelfSignedCert(ips) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const spkiDer = publicKey.export({ type: 'spki', format: 'der' });
  const keyPem = privateKey.export({ type: 'pkcs8', format: 'pem' });

  const sha256Rsa = derSeq([derOid('1.2.840.113549.1.1.11'), Buffer.from([0x05, 0x00])]);
  const cnAttr = derSeq([derOid('2.5.4.3'), derWrap(0x0c, Buffer.from('Momo Web Local', 'utf8'))]);
  const name = derSeq([derSet([cnAttr])]);

  const now = Date.now();
  const notBefore = new Date(now - 86400_000);
  const notAfter = new Date(now + 365 * 86400_000);

  const sanEntries = [
    derWrap(0x82, Buffer.from('localhost', 'ascii')),
    derWrap(0x87, Buffer.from([127, 0, 0, 1]))
  ];
  for (const ip of ips) {
    const octets = ip.split('.').map(Number);
    if (octets.length === 4 && octets.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
      sanEntries.push(derWrap(0x87, Buffer.from(octets)));
    }
  }

  const extBasic = derSeq([derOid('2.5.29.19'), Buffer.from([0x01, 0x01, 0xff]), derOctet(derSeq([]))]);
  const extUsage = derSeq([derOid('2.5.29.15'), Buffer.from([0x01, 0x01, 0xff]), derOctet(derBitString(Buffer.from([0xa0]), 5))]);
  const extEku = derSeq([derOid('2.5.29.37'), derOctet(derSeq([derOid('1.3.6.1.5.5.7.3.1')]))]);
  const extSan = derSeq([derOid('2.5.29.17'), derOctet(derSeq(sanEntries))]);
  const extensions = derWrap(0xa3, derSeq([extBasic, extUsage, extEku, extSan]));

  const serial = randomBytes(16);
  serial[0] &= 0x7f;
  if (serial[0] === 0) serial[0] = 1;

  const tbs = derSeq([
    derWrap(0xa0, derInt(2)), // v3
    derInt(serial),
    sha256Rsa,
    name,
    derSeq([derUtcTime(notBefore), derUtcTime(notAfter)]),
    name,
    spkiDer,
    extensions
  ]);

  const signature = sign('sha256', tbs, privateKey);
  const certDer = derSeq([tbs, sha256Rsa, derBitString(signature, 0)]);
  const b64 = certDer.toString('base64').match(/.{1,64}/g).join('\n');
  const certPem = `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----\n`;

  // Sanity-check generated X.509 certificate with Node crypto
  new X509Certificate(certPem);
  return { key: keyPem, cert: certPem };
}

export function ensureLocalTlsCert(rootDir) {
  const dir = resolve(rootDir, 'certs');
  const keyPath = resolve(dir, 'key.pem');
  const certPath = resolve(dir, 'cert.pem');
  const ips = getLanIPv4List();

  if (existsSync(keyPath) && existsSync(certPath)) {
    try {
      const certPem = readFileSync(certPath, 'utf8');
      const keyPem = readFileSync(keyPath, 'utf8');
      const x509 = new X509Certificate(certPem);
      const validTo = Date.parse(x509.validTo);
      const san = x509.subjectAltName || '';
      const coversIps = ips.every((ip) => san.includes('IP Address:' + ip));
      if (coversIps && validTo - Date.now() > 7 * 86400_000) {
        return { key: keyPem, cert: certPem, ips };
      }
    } catch {}
  }

  mkdirSync(dir, { recursive: true });
  const pair = createSelfSignedCert(ips);
  writeFileSync(keyPath, pair.key, 'utf8');
  writeFileSync(certPath, pair.cert, 'utf8');
  return { ...pair, ips };
}
