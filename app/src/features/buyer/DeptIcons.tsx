/**
 * 首頁「依科系瀏覽」每個學系的圖示與磚上短名（4 號）。
 * 風格沿用 HomeTiles：64×64、實心深棕＋米色細節。語文類用「對話框＋代表文字」，其餘用代表物件。
 * 第一格是使用者自己的科系，另外三格每次打開首頁隨機（pickDepartmentTiles）。
 */
import type { ReactNode } from 'react';
import { DEPARTMENTS } from '../../reference/nccu';
import { TILE_ICONS } from './HomeTiles';

const INK = '#7A5232';
const CREAM = '#F8E9DA';
const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",Inter,sans-serif';

const svg = (children: ReactNode) => <svg viewBox="0 0 64 64" aria-hidden="true">{children}</svg>;

/** 書本＋中文字（文學院） */
const bookGlyph = (ch: string) => svg(<>
  <path fill={INK} d="M8 8h40a8 8 0 0 1 8 8v40H16a8 8 0 0 1-8-8Z" />
  <path fill={CREAM} d="M14 46h36v4H16a2 2 0 0 1 0-4Z" />
  <text x="32" y="38" textAnchor="middle" fontSize="26" fontWeight="700" fill={CREAM} fontFamily={FONT}>{ch}</text>
</>);

/** 對話框＋該語言的字（外語學院） */
const speechGlyph = (ch: string, size = 26) => svg(<>
  <path fill={INK} d="M10 8h44a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H28l-12 10v-10h-6a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z" />
  <text x="32" y={28 + size * 0.36} textAnchor="middle" fontSize={size} fontWeight="700" fill={CREAM} fontFamily={FONT}>{ch}</text>
</>);

/** 圓形徽章＋符號 */
const badgeGlyph = (ch: string, size = 30) => svg(<>
  <circle cx="32" cy="32" r="26" fill={INK} />
  <text x="32" y={32 + size * 0.36} textAnchor="middle" fontSize={size} fontWeight="700" fill={CREAM} fontFamily={FONT}>{ch}</text>
</>);

const columnsParts = (<>
  <path fill={INK} d="M32 6 4 20h56Z" />
  <rect x="6" y="22" width="52" height="5" fill={INK} />
  <path fill={INK} d="M11 30h6v18h-6Zm12 0h6v18h-6Zm12 0h6v18h-6Zm12 0h6v18h-6Z" />
  <rect x="4" y="50" width="56" height="7" rx="1.5" fill={INK} />
</>);
const columns = svg(columnsParts);

export const DEPT_ICONS: Record<string, ReactNode> = {
  // 文學院
  chinese: bookGlyph('中'),
  history: svg(<>
    <path fill={INK} d="M14 6h34a6 6 0 0 1 0 12h-2v34a6 6 0 0 1-6 6H16a6 6 0 0 1 0-12h2V12a6 6 0 0 0-4-6Z" />
    <text x="32" y="42" textAnchor="middle" fontSize="22" fontWeight="700" fill={CREAM} fontFamily={FONT}>史</text>
  </>),
  philosophy: svg(<>
    <path fill={INK} d="M32 6c13 0 22 9 22 20 0 8-5 13-9 17v7H21v-7c-4-4-9-9-9-17C12 15 20 6 32 6Z" />
    <rect x="22" y="53" width="20" height="5" rx="2.5" fill={INK} />
    <text x="33" y="37" textAnchor="middle" fontSize="24" fontWeight="700" fill={CREAM} fontFamily={FONT}>?</text>
  </>),
  // 社會科學學院
  ps: columns,
  sociology: svg(<>
    <circle cx="32" cy="16" r="9" fill={INK} /><path fill={INK} d="M16 50c0-10 7-17 16-17s16 7 16 17Z" />
    <circle cx="12" cy="24" r="6" fill={INK} /><path fill={INK} d="M2 50c0-8 4-13 10-13 3 0 5 1 7 3-3 3-5 6-5 10Z" />
    <circle cx="52" cy="24" r="6" fill={INK} /><path fill={INK} d="M62 50c0-8-4-13-10-13-3 0-5 1-7 3 3 3 5 6 5 10Z" />
  </>),
  pf: svg(<>
    <ellipse cx="32" cy="46" rx="22" ry="8" fill={INK} /><rect x="10" y="34" width="44" height="12" fill={INK} />
    <ellipse cx="32" cy="34" rx="22" ry="8" fill={CREAM} stroke={INK} strokeWidth="3" />
    <ellipse cx="32" cy="22" rx="22" ry="8" fill={INK} /><rect x="10" y="14" width="44" height="8" fill={INK} />
    <ellipse cx="32" cy="14" rx="22" ry="8" fill={INK} stroke={CREAM} strokeWidth="2" />
  </>),
  pa: svg(<>
    <rect x="12" y="8" width="40" height="50" rx="4" fill={INK} />
    <rect x="24" y="4" width="16" height="9" rx="3" fill={INK} stroke={CREAM} strokeWidth="2" />
    <path stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" fill="none" d="m19 24 4 4 7-7M19 40l4 4 7-7M35 25h11M35 41h11" />
  </>),
  land: svg(<>
    <path fill={INK} d="M4 14 22 8l20 6 18-6v42l-18 6-20-6-18 6Z" />
    <path fill={CREAM} d="M32 18a10 10 0 0 1 10 10c0 8-10 18-10 18S22 36 22 28a10 10 0 0 1 10-10Z" />
    <circle cx="32" cy="28" r="4" fill={INK} />
  </>),
  econ: TILE_ICONS.ECON,
  ethnology: svg(<>
    <path fill={INK} d="M48 4C26 8 14 26 14 46l-6 12 4 2 6-11c20 0 34-13 34-35Z" />
    <path stroke={CREAM} strokeWidth="2.5" strokeLinecap="round" fill="none" d="M44 12 18 48M24 34h10M30 26h10M35 19h8" />
  </>),
  // 商學院
  ib: svg(<>
    <path fill={INK} d="M4 38h56l-8 14H12Z" />
    <rect x="12" y="26" width="12" height="10" fill={INK} /><rect x="26" y="26" width="12" height="10" fill={INK} /><rect x="40" y="26" width="12" height="10" fill={INK} />
    <rect x="19" y="14" width="12" height="10" fill={INK} /><rect x="33" y="14" width="12" height="10" fill={INK} />
    <path stroke={INK} strokeWidth="3" strokeLinecap="round" d="M2 58c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" fill="none" />
  </>),
  money: svg(<>
    {columnsParts}
    <circle cx="32" cy="15" r="5" fill={CREAM} />
  </>),
  acct: svg(<>
    <rect x="12" y="4" width="40" height="56" rx="6" fill={INK} />
    <rect x="18" y="10" width="28" height="12" rx="2" fill={CREAM} />
    <path fill={CREAM} d="M18 28h7v7h-7Zm10.5 0h7v7h-7ZM39 28h7v7h-7ZM18 39h7v7h-7Zm10.5 0h7v7h-7ZM39 39h7v14h-7ZM18 50h7v3h-7Zm10.5 0h7v3h-7Z" />
  </>),
  stat: TILE_ICONS.STAT,
  ba: svg(<>
    <path fill={INK} d="M24 8h16a4 4 0 0 1 4 4v4h-6v-2H26v2h-6v-4a4 4 0 0 1 4-4Z" />
    <rect x="4" y="16" width="56" height="40" rx="6" fill={INK} />
    <rect x="4" y="32" width="56" height="3" fill={CREAM} /><rect x="27" y="29" width="10" height="9" rx="2" fill={CREAM} />
  </>),
  mis: TILE_ICONS.MIS,
  fin: svg(<>
    <path stroke={INK} strokeWidth="4" strokeLinecap="round" d="M6 6v52h52" fill="none" />
    <path stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" d="m14 46 12-14 9 8 17-20" />
    <path fill={INK} d="M44 14h14v14Z" />
  </>),
  rmi: svg(<>
    <path fill={INK} d="M32 4 8 12v18c0 15 10 25 24 30 14-5 24-15 24-30V12Z" />
    <path stroke={CREAM} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" d="m21 32 8 8 14-16" />
  </>),
  // 傳播學院
  journalism: svg(<>
    <path fill={INK} d="M8 8h40v44a4 4 0 0 0 4 4H12a4 4 0 0 1-4-4Z" /><path fill={INK} d="M50 20h8v32a4 4 0 0 1-8 0Z" />
    <rect x="14" y="14" width="28" height="8" fill={CREAM} />
    <path stroke={CREAM} strokeWidth="3" strokeLinecap="round" d="M14 30h12M14 37h12M14 44h12M31 30h11M31 37h11M31 44h11" />
  </>),
  advertising: svg(<>
    <path fill={INK} d="M6 24h10l30-16v48L16 40H6Z" />
    <path fill={INK} d="M14 40h10l4 16h-9Z" />
    <path stroke={INK} strokeWidth="4" strokeLinecap="round" d="M52 24c3 2 4 5 4 8s-1 6-4 8" fill="none" />
  </>),
  rtv: svg(<>
    <path stroke={INK} strokeWidth="4" strokeLinecap="round" d="m22 4 10 10 10-10" fill="none" />
    <rect x="4" y="14" width="56" height="40" rx="6" fill={INK} />
    <rect x="10" y="20" width="36" height="28" rx="3" fill={CREAM} />
    <circle cx="53" cy="26" r="3" fill={CREAM} /><circle cx="53" cy="36" r="3" fill={CREAM} />
    <path fill={INK} d="M23 27v14l11-7Z" />
  </>),
  'comm-bachelor': svg(<>
    <path fill={INK} d="M30 22h-3l-7 40h6l2-12h8l2 12h6l-7-40h-3Zm-1 22 3-16 3 16Z" />
    <circle cx="32" cy="18" r="5" fill={INK} />
    <path stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" d="M20 8a17 17 0 0 0 0 20M44 8a17 17 0 0 1 0 20M12 2a28 28 0 0 0 0 32M52 2a28 28 0 0 1 0 32" />
  </>),
  'comm-undeclared': svg(<>
    <path fill={INK} d="M6 8h34a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H20l-9 8v-8H6a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z" />
    <path fill={INK} stroke={CREAM} strokeWidth="2.5" d="M58 24H30a4 4 0 0 0-4 4v16a4 4 0 0 0 4 4h16l8 7v-7h4a4 4 0 0 0 4-4V28a4 4 0 0 0-4-4Z" />
  </>),
  // 外國語文學院
  english: speechGlyph('A', 30),
  arabic: speechGlyph('ع', 30),
  slavic: speechGlyph('Я', 28),
  japanese: speechGlyph('あ'),
  korean: speechGlyph('한'),
  turkish: speechGlyph('Ç', 28),
  european: speechGlyph('É', 28),
  sea: speechGlyph('ơ', 30),
  'sea-program': svg(<>
    <circle cx="32" cy="32" r="26" fill={INK} />
    <path fill={CREAM} d="M24 14c6 2 8 6 6 10s-8 4-8 9 6 6 6 12l-4 4c-5-4-10-11-10-17 0-8 4-15 10-18Zm16 18c4 0 8 3 8 7s-3 9-7 10c-2-3-5-5-5-9s1-8 4-8Z" />
  </>),
  // 法學院
  law: svg(<>
    <path stroke={INK} strokeWidth="4" strokeLinecap="round" d="M32 6v48M12 14h40M20 58h24" fill="none" />
    <path fill={INK} d="M4 34 12 16l8 18a8 8 0 0 1-16 0Zm40 0 8-18 8 18a8 8 0 0 1-16 0Z" />
  </>),
  // 理學院
  math: badgeGlyph('π', 32),
  psy: TILE_ICONS.PSY,
  ep: svg(<>
    <circle cx="32" cy="32" r="6" fill={INK} />
    <g stroke={INK} strokeWidth="3.5" fill="none">
      <ellipse cx="32" cy="32" rx="27" ry="10" />
      <ellipse cx="32" cy="32" rx="27" ry="10" transform="rotate(60 32 32)" />
      <ellipse cx="32" cy="32" rx="27" ry="10" transform="rotate(120 32 32)" />
    </g>
  </>),
  // 國際事務學院
  diplomacy: svg(<>
    <circle cx="32" cy="32" r="27" fill={INK} />
    <g stroke={CREAM} strokeWidth="2.5" fill="none">
      <ellipse cx="32" cy="32" rx="11" ry="27" /><path d="M5 32h54M9 18h46M9 46h46M32 5v54" />
    </g>
  </>),
  // 教育學院
  education: svg(<>
    <rect x="4" y="8" width="56" height="38" rx="4" fill={INK} />
    <path stroke={CREAM} strokeWidth="3" strokeLinecap="round" d="M12 20h20M12 28h28M12 36h14" fill="none" />
    <path stroke={INK} strokeWidth="4" strokeLinecap="round" d="m22 46-6 12M42 46l6 12" fill="none" />
    <rect x="44" y="34" width="10" height="5" rx="1" fill={CREAM} />
  </>),
  // 創新國際學院
  ici: svg(<>
    <path fill={INK} d="M60 10c-2-3-6-3-9 0L40 21 12 14l-5 5 22 12-9 10-8-1-4 4 10 5 5 10 4-4-1-8 10-9 12 22 5-5-7-28 11-11c3-3 3-7 0-9Z" />
  </>),
  // 資訊學院
  cs: svg(<>
    <rect x="4" y="8" width="56" height="48" rx="6" fill={INK} />
    <path stroke={CREAM} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" d="m22 22-10 10 10 10M42 22l10 10-10 10M36 18l-8 28" />
  </>),
  dct: svg(<>
    <path fill={INK} d="M18 16h28c9 0 14 9 14 20s-3 18-9 18c-5 0-7-6-11-8H24c-4 2-6 8-11 8-6 0-9-7-9-18s5-20 14-20Z" />
    <path stroke={CREAM} strokeWidth="4" strokeLinecap="round" d="M14 32h12M20 26v12" fill="none" />
    <circle cx="44" cy="28" r="3" fill={CREAM} /><circle cx="50" cy="35" r="3" fill={CREAM} />
  </>),
  ai: svg(<>
    <path stroke={INK} strokeWidth="3.5" strokeLinecap="round" d="M22 4v8M32 4v8M42 4v8M22 52v8M32 52v8M42 52v8M4 22h8M4 32h8M4 42h8M52 22h8M52 32h8M52 42h8" fill="none" />
    <rect x="12" y="12" width="40" height="40" rx="6" fill={INK} />
    <text x="32" y="40" textAnchor="middle" fontSize="20" fontWeight="800" fill={CREAM} fontFamily={FONT}>AI</text>
  </>),
  // X 實驗學院
  sport: svg(<>
    <circle cx="32" cy="32" r="27" fill={INK} />
    <path stroke={CREAM} strokeWidth="3" fill="none" d="M5 32h54M32 5v54M13 13c9 9 9 29 0 38M51 13c-9 9-9 29 0 38" />
  </>),
};

/** 磚上的短名：英文介面用縮寫、中文介面用簡稱 */
export const DEPT_SHORT: Record<string, { en: string; zh: string }> = {
  chinese: { en: 'CHI', zh: '中文' }, history: { en: 'HIS', zh: '歷史' }, philosophy: { en: 'PHIL', zh: '哲學' },
  ps: { en: 'PS', zh: '政治' }, sociology: { en: 'SOC', zh: '社會' }, pf: { en: 'PF', zh: '財政' }, pa: { en: 'PA', zh: '公行' },
  land: { en: 'LAND', zh: '地政' }, econ: { en: 'ECON', zh: '經濟' }, ethnology: { en: 'ETH', zh: '民族' },
  ib: { en: 'IB', zh: '國貿' }, money: { en: 'MB', zh: '金融' }, acct: { en: 'ACCT', zh: '會計' }, stat: { en: 'STAT', zh: '統計' },
  ba: { en: 'BA', zh: '企管' }, mis: { en: 'MIS', zh: '資管' }, fin: { en: 'FIN', zh: '財管' }, rmi: { en: 'RMI', zh: '風管' },
  journalism: { en: 'JOUR', zh: '新聞' }, advertising: { en: 'AD', zh: '廣告' }, rtv: { en: 'RTV', zh: '廣電' },
  'comm-bachelor': { en: 'COMM', zh: '傳播學程' }, 'comm-undeclared': { en: 'COMM-U', zh: '傳院不分系' },
  english: { en: 'ENG', zh: '英文' }, arabic: { en: 'ARAB', zh: '阿語' }, slavic: { en: 'SLAV', zh: '斯語' }, japanese: { en: 'JPN', zh: '日文' },
  korean: { en: 'KOR', zh: '韓文' }, turkish: { en: 'TURK', zh: '土語' }, european: { en: 'EURO', zh: '歐語' }, sea: { en: 'SEA', zh: '東南亞' },
  'sea-program': { en: 'SEALC', zh: '東南亞學程' }, law: { en: 'LAW', zh: '法律' }, math: { en: 'MATH', zh: '應數' }, psy: { en: 'PSY', zh: '心理' },
  ep: { en: 'EP', zh: '電物' }, diplomacy: { en: 'DIPL', zh: '外交' }, education: { en: 'EDU', zh: '教育' }, ici: { en: 'ICI', zh: '創國' },
  cs: { en: 'CS', zh: '資科' }, dct: { en: 'DCT', zh: '數位內容' }, ai: { en: 'AI', zh: 'AI 學程' }, sport: { en: 'SPORT', zh: '運動' },
};

/** 沒設定科系時沿用 Figma 的四格 */
export const DEFAULT_TILE_DEPTS = ['mis', 'stat', 'psy', 'econ'];

/** 第一格＝自己的科系；其餘三格從其他學系隨機挑（不重複） */
export function pickDepartmentTiles(myDeptId: string | undefined, random: () => number = Math.random): string[] {
  const known = DEPARTMENTS.map((d) => d.id).filter((id) => DEPT_ICONS[id]);
  if (!myDeptId || !known.includes(myDeptId)) return DEFAULT_TILE_DEPTS;
  const pool = known.filter((id) => id !== myDeptId);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return [myDeptId, ...pool.slice(0, 3)];
}
