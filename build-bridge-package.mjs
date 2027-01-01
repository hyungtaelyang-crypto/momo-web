import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLanIPv4List } from './tls-cert.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const srcDir = resolve(root, 'chrome-bridge');
const manifest = JSON.parse(readFileSync(resolve(srcDir, 'manifest.json'), 'utf8'));
const ver = manifest.version || '1.2.0';
const distDir = resolve(root, 'dist');
const unpackedDir = resolve(distDir, 'momo-web-ai-bridge');
const zipPath = resolve(distDir, `momo-web-ai-bridge-v${ver}.zip`);

const FILES = [
  'manifest.json',
  'background.js',
  'content.js',
  'popup.html',
  'popup.js',
  'icon.png'
];

const lanIps = getLanIPv4List();
const lanHint = lanIps.length
  ? lanIps.map((ip) => `  - HTTPS (마이크 음성 가능): https://${ip}:10000\n  - HTTP  (일반 접속)     : http://${ip}:10000`).join('\n')
  : '  - 이 PC 접속: http://localhost:10000';

const readmeTxt = `Momo Web AI Bridge v${ver} — 독립 크롬 확장 패키지 설치 방법
====================================================================

1. 이 ZIP 파일의 압축을 아무 폴더에나 풀어 주세요.
   (압축을 푼 폴더 안에 manifest.json 파일이 바로 들어 있습니다.)

2. 크롬(또는 엣지) 주소창에 아래 주소를 입력해 이동하세요:
   chrome://extensions

3. 오른쪽 위의 [개발자 모드] 스위치를 켜 주세요.

4. 왼쪽 위의 [압축해제된 확장 프로그램을 로드합니다] 버튼을 누르고,
   압축을 푼 폴더(momo-web-ai-bridge)를 선택하면 설치 완료!

5. 모모 웹 서비스 연결 방법:
   - 호스트 PC가 켜져 있으면 브라우저에서 모모 웹 페이지를 열어 주세요:
${lanHint}
     (다른 PC에서 https:// 주소로 처음 접속할 때 보안 경고가 뜨면
      [고급] -> [안전하지 않음으로 이동]을 1회 눌러 주세요.)
   - 크롬 오른쪽 위 퍼즐(확장) 아이콘에서 [Momo Web AI Bridge]를 열면
     열려 있는 모모 웹 주소가 자동으로 감지되어 연결됩니다.
   - 연동할 웹 AI 탭(Gemini, DeepSeek, Kimi, ChatGPT, Claude 등)을 고르고
     [선택한 탭 연결 + 아바타 규칙 넣기] 버튼을 누르면 바로 대화할 수 있어요!

6. 여러 PC에서 동시에 쓸 때:
   - 모모 웹 메뉴의 [웹 서비스 주소 · 크롬 확장 다운로드]와 확장 팝업의
     [방 코드] 칸에 같은 단어(예: desk2)를 넣으면 대화가 섞이지 않습니다.
`;

// 1. Create clean unpacked standalone folder
rmSync(unpackedDir, { recursive: true, force: true });
mkdirSync(unpackedDir, { recursive: true });
for (const f of FILES) {
  copyFileSync(resolve(srcDir, f), resolve(unpackedDir, f));
}
writeFileSync(resolve(unpackedDir, '설치방법.txt'), readmeTxt, 'utf8');

// 2. Build standard ZIP archive (CRC32 + Deflate, UTF-8 filename flag 0x0800)
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[i] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const entries = [...FILES, '설치방법.txt'].map((name) => ({
  name: `momo-web-ai-bridge/${name}`,
  data: readFileSync(resolve(unpackedDir, name))
}));

const localParts = [];
const centralParts = [];
let offset = 0;

for (const e of entries) {
  const nameBuf = Buffer.from(e.name, 'utf8');
  const raw = e.data;
  const comp = deflateRawSync(raw, { level: 9 });
  const useDeflate = comp.length < raw.length;
  const payload = useDeflate ? comp : raw;
  const method = useDeflate ? 8 : 0;
  const crc = crc32(raw);

  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0);
  lh.writeUInt16LE(20, 4);
  lh.writeUInt16LE(0x0800, 6); // UTF-8
  lh.writeUInt16LE(method, 8);
  lh.writeUInt16LE(0, 10);
  lh.writeUInt16LE(0, 12);
  lh.writeUInt32LE(crc, 14);
  lh.writeUInt32LE(payload.length, 18);
  lh.writeUInt32LE(raw.length, 22);
  lh.writeUInt16LE(nameBuf.length, 26);
  lh.writeUInt16LE(0, 28);
  localParts.push(lh, nameBuf, payload);

  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0);
  ch.writeUInt16LE(20, 4);
  ch.writeUInt16LE(20, 6);
  ch.writeUInt16LE(0x0800, 8);
  ch.writeUInt16LE(method, 10);
  ch.writeUInt16LE(0, 12);
  ch.writeUInt16LE(0, 14);
  ch.writeUInt32LE(crc, 16);
  ch.writeUInt32LE(payload.length, 20);
  ch.writeUInt32LE(raw.length, 24);
  ch.writeUInt16LE(nameBuf.length, 28);
  ch.writeUInt16LE(0, 30);
  ch.writeUInt16LE(0, 32);
  ch.writeUInt16LE(0, 34);
  ch.writeUInt16LE(0, 36);
  ch.writeUInt32LE(0, 38);
  ch.writeUInt32LE(offset, 42);
  centralParts.push(ch, nameBuf);

  offset += lh.length + nameBuf.length + payload.length;
}

const centralBuf = Buffer.concat(centralParts);
const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(0, 4);
eocd.writeUInt16LE(0, 6);
eocd.writeUInt16LE(entries.length, 8);
eocd.writeUInt16LE(entries.length, 10);
eocd.writeUInt32LE(centralBuf.length, 12);
eocd.writeUInt32LE(offset, 16);
eocd.writeUInt16LE(0, 20);

const zipBuf = Buffer.concat([...localParts, centralBuf, eocd]);
writeFileSync(zipPath, zipBuf);

console.log(JSON.stringify({
  ok: true,
  version: ver,
  unpackedDir,
  zipPath,
  zipBytes: zipBuf.length,
  files: entries.map((e) => e.name)
}, null, 2));
