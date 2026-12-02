/**
 * 示範商品（虛構）。老師、課程、書名皆為虛構；sourceType 一律 demo，不得被當成教師官方指定。
 *
 * 涵蓋：兩位老師（王示範、陳範例）、兩門課、兩個學年度（114、115）、上／下學期、不同版次（13、14）、
 * 同書不同賣家、三種交易狀態、逐章完整／部分／未揭露、草稿與待付款。
 *
 * 搜尋陷阱：acc14-a 有「王示範 114 上」與「陳範例 115 上」兩筆紀錄；
 * 查「王示範＋115」不得命中 acc14-a（不能把兩筆紀錄的欄位拼成精準結果）。
 */
import type { ChapterCondition, CourseUse, Listing } from '../contracts';
import { FIXTURE_IDS } from './ids';

const L = FIXTURE_IDS.listings;
const U = FIXTURE_IDS.users;

const DEMO_NOTE = '虛構示範資料，非真實課程或老師指定用書';
const T0 = '2026-11-20T02:00:00.000Z';

function courseUse(
  id: string,
  teacherName: string,
  courseName: string,
  academicYear: number,
  semester: CourseUse['semester'],
  edition: string,
): CourseUse {
  // 4 號補充：依課名帶入科系代碼（選填欄位），供依科系陳列
  const department = courseName.startsWith('會計學') ? 'acct' : courseName.startsWith('個體經濟學') ? 'econ' : undefined;
  return { id, teacherName, courseName, academicYear, semester, edition, sourceType: 'demo', sourceNote: DEMO_NOTE, ...(department ? { department } : {}) };
}

function chapter(
  chapterNumber: number,
  chapterTitle: string,
  overrides: Partial<Omit<ChapterCondition, 'chapterNumber' | 'chapterTitle'>> = {},
): ChapterCondition {
  return {
    chapterNumber,
    chapterTitle,
    highlighting: 'none',
    exercises: 'blank',
    notes: 'none',
    noteText: '',
    photoUrls: [],
    ...overrides,
  };
}

const ACC_TITLE = '會計學原理（示範教材）';
const ACC_AUTHOR = '林虛構、張範本';
const ACC_CHAPTERS = [
  '會計概論',
  '會計循環',
  '調整分錄',
  '結帳與工作底稿',
  '買賣業會計',
  '存貨',
  '內部控制與現金',
  '應收款項',
  '不動產廠房設備',
  '負債',
];

export const demoListings: readonly Listing[] = [
  {
    id: L.accounting14SellerA,
    sellerId: U.sellerA,
    title: ACC_TITLE,
    author: ACC_AUTHOR,
    edition: '第14版',
    priceTwd: 450,
    description: '上學期使用，書況整體良好。第3章有螢光筆、第5章習題寫過、第8章有鉛筆筆記，其他章節乾淨。',
    coverUrl: null,
    courseUses: [
      courseUse('cu-acc14a-1', '王示範', '會計學（一）', 114, 'first', '第14版'),
      courseUse('cu-acc14a-2', '陳範例', '會計學（一）', 115, 'first', '第14版'),
    ],
    chapterConditions: ACC_CHAPTERS.map((title, i) => {
      const n = i + 1;
      if (n === 3) return chapter(n, title, { highlighting: 'heavy', noteText: '螢光筆標重點，約一半頁面' });
      if (n === 5) return chapter(n, title, { exercises: 'completed', noteText: '章末習題全部用原子筆作答' });
      if (n === 8) return chapter(n, title, { notes: 'heavy', noteText: '頁邊有鉛筆補充筆記，可擦' });
      return chapter(n, title);
    }),
    chapterDisclosure: 'complete',
    totalChapters: 10,
    defects: ['封面右下角輕微折痕'],
    noKnownDefects: false,
    tradeStatus: 'available',
    publicationStatus: 'published',
    revision: 3,
    createdAt: T0,
    updatedAt: '2026-11-21T03:00:00.000Z',
  },
  {
    id: L.accounting14SellerB,
    sellerId: U.sellerB,
    title: ACC_TITLE,
    author: ACC_AUTHOR,
    edition: '第14版',
    priceTwd: 380,
    description: '只填了前三章的狀況，後面章節沒有逐頁檢查。',
    coverUrl: null,
    courseUses: [courseUse('cu-acc14b-1', '王示範', '會計學（一）', 114, 'first', '第14版')],
    chapterConditions: [
      chapter(1, ACC_CHAPTERS[0]),
      chapter(2, ACC_CHAPTERS[1], { highlighting: 'some' }),
      chapter(3, ACC_CHAPTERS[2], { exercises: 'partial', noteText: '前半習題有寫' }),
    ],
    chapterDisclosure: 'partial',
    totalChapters: 10,
    defects: [],
    noKnownDefects: true,
    tradeStatus: 'reserved',
    publicationStatus: 'published',
    revision: 2,
    createdAt: '2026-11-22T05:00:00.000Z',
    updatedAt: '2026-11-25T09:30:00.000Z',
  },
  {
    id: L.accounting13SellerB,
    sellerId: U.sellerB,
    title: ACC_TITLE,
    author: ACC_AUTHOR,
    edition: '第13版',
    priceTwd: 250,
    description: '舊版，章節狀況未逐章確認。',
    coverUrl: null,
    courseUses: [courseUse('cu-acc13b-1', '王示範', '會計學（一）', 114, 'second', '第13版')],
    chapterConditions: [],
    chapterDisclosure: 'unknown',
    totalChapters: null,
    defects: ['書背有膠帶補強'],
    noKnownDefects: false,
    tradeStatus: 'sold',
    publicationStatus: 'published',
    revision: 1,
    createdAt: '2026-11-10T01:00:00.000Z',
    updatedAt: '2026-11-28T12:00:00.000Z',
  },
  {
    id: L.micro5SellerA,
    sellerId: U.sellerA,
    title: '個體經濟學（示範教材）',
    author: '吳假名',
    edition: '第5版',
    priceTwd: 520,
    description: '下學期用書，前兩章有少量筆記。',
    coverUrl: null,
    courseUses: [courseUse('cu-micro5a-1', '陳範例', '個體經濟學', 115, 'second', '第5版')],
    chapterConditions: [
      chapter(1, '供給與需求', { notes: 'some', noteText: '鉛筆補充例題' }),
      chapter(2, '彈性', { notes: 'some', highlighting: 'some' }),
    ],
    chapterDisclosure: 'partial',
    totalChapters: 12,
    defects: [],
    noKnownDefects: true,
    tradeStatus: 'available',
    publicationStatus: 'published',
    revision: 1,
    createdAt: '2026-11-26T04:00:00.000Z',
    updatedAt: '2026-11-26T04:00:00.000Z',
  },
  {
    // 未完成草稿：沒有老師用書、沒有書價；不能進付款
    id: L.draftSellerA,
    sellerId: U.sellerA,
    title: '統計學（示範教材）',
    author: '',
    edition: '第3版',
    priceTwd: null,
    description: '',
    coverUrl: null,
    courseUses: [],
    chapterConditions: [],
    chapterDisclosure: 'unknown',
    totalChapters: null,
    defects: [],
    noKnownDefects: false,
    tradeStatus: 'available',
    publicationStatus: 'draft',
    revision: 1,
    createdAt: '2026-11-30T06:00:00.000Z',
    updatedAt: '2026-11-30T06:00:00.000Z',
  },
  {
    // 待付款：資料完整，等 6 號模擬付款成功後發布；不得出現在公開搜尋
    id: L.pendingSellerB,
    sellerId: U.sellerB,
    title: '個體經濟學（示範教材）',
    author: '吳假名',
    edition: '第5版',
    priceTwd: 480,
    description: '幾乎全新，只翻過前幾章。',
    coverUrl: null,
    courseUses: [courseUse('cu-pendingb-1', '陳範例', '個體經濟學', 115, 'second', '第5版')],
    chapterConditions: [],
    chapterDisclosure: 'unknown',
    totalChapters: null,
    defects: [],
    noKnownDefects: true,
    tradeStatus: 'available',
    publicationStatus: 'pendingPayment',
    revision: 2,
    createdAt: '2026-12-01T02:00:00.000Z',
    updatedAt: '2026-12-01T02:30:00.000Z',
  },
];
