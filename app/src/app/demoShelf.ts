/**
 * App 展示用的示範資料（4 號）— 沿用 Figma 與最初提供的範例：
 * 人物 Wayne Huang／Princess Chen／Doris Huang／Alex Chen，書籍 Foundation of Economics、Financial Accounting with IFRS 等。
 *
 * - 身分沿用 5 號 fixtures 的使用者 ID（FIXTURE_IDS.users），只換顯示名稱與信箱，catalog／chat／auth 才對得上。
 * - 商品與對話以 5 號契約格式撰寫，App 組合服務時用 catalog 的 seedListings、chat 的 seedConversations／seedMessages 寫入。
 * - 5 號自己的示範資料（app/src/fixtures）不動，仍供 5 號自檢使用。
 *
 * 老師皆為虛構；依科系陳列用的課名取自政大公開課程資料（reference/nccu.ts），
 * 但「哪本書對應哪門課」是示範資料，不代表政大或任何老師的指定用書。書名／作者為公開出版品。
 *
 * 刻意涵蓋的測試情境（TEST_PLAN T01–T03、T08、T11）：
 * - 兩位老師、114／115 兩學年、上／下學期、8th／9th 兩版次；同書不同賣家
 * - 三種交易狀態；第3章劃記、第5章已作答、第8章筆記（stub-econ-8-doris，complete）；partial／unknown 揭露
 * - 「拼湊陷阱」stub-econ-8-trap：老師甲 114 下 ＋ 老師乙 115 上；搜「老師甲＋115＋上」不得命中
 * - 舊示範資料：老師、科系未提供（stub-calculus-legacy）；待付款草稿（stub-draft-pending）不得出現在搜尋
 */
import type { ChapterCondition, Conversation, Listing, Message, Semester, User } from '../contracts';
import { FIXTURE_IDS } from '../fixtures';

const U = FIXTURE_IDS.users;
/** 範例人物 → 5 號使用者 ID */
export const DEMO_PEOPLE = {
  wayne: U.unverified,
  princess: U.buyer,
  doris: U.sellerA,
  alex: U.sellerB,
} as const;

/** 範例身分（顯示名稱沿用 Figma；信箱一律虛構 example.test） */
export function getDemoPeople(): User[] {
  return [
    { id: DEMO_PEOPLE.wayne, displayName: 'Wayne Huang', email: 'wayne@example.test', verificationStatus: 'unverified' },
    { id: DEMO_PEOPLE.princess, displayName: 'Princess Chen', email: 'princess@example.test', verificationStatus: 'demoVerified' },
    { id: DEMO_PEOPLE.doris, displayName: 'Doris Huang', email: 'doris@example.test', verificationStatus: 'demoVerified' },
    { id: DEMO_PEOPLE.alex, displayName: 'Alex Chen', email: 'alex@example.test', verificationStatus: 'demoVerified' },
  ];
}

export const DEMO_TEACHER_A = '林虛構';
export const DEMO_TEACHER_B = '歐陽示範長名老師（虛構）';
const COURSE_ECON = '經濟學';
const COURSE_ACC = '中級會計學（一）';
const T0 = '2026-11-20T09:00:00.000Z';
const DEMO_NOTE = 'Demo data — not an official NCCU book list.';
const T_WANG = '王示範（虛構）';
const T_CHEN = '陳範例（虛構）';
const T_CHANG = '張虛擬（虛構）';

function ch(n: number, title: string, over: Partial<ChapterCondition> = {}): ChapterCondition {
  return { chapterNumber: n, chapterTitle: title, highlighting: 'none', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [], ...over };
}

const ECON_CHAPTERS = [
  'Ten Principles of Economics', 'Thinking Like an Economist', 'Interdependence and the Gains from Trade',
  'Supply and Demand', 'Elasticity and Its Application', 'Supply, Demand, and Government Policies',
  'Consumers, Producers, and Efficiency', 'Application: The Costs of Taxation', 'Application: International Trade',
  'Externalities',
];

function base(over: Partial<Listing> & Pick<Listing, 'id' | 'sellerId' | 'title' | 'edition' | 'priceTwd'>): Listing {
  const l: Listing = {
    author: '', description: '', coverUrl: null, courseUses: [], chapterConditions: [], chapterDisclosure: 'unknown',
    totalChapters: null, defects: [], noKnownDefects: false, tradeStatus: 'available', publicationStatus: 'published', revision: 1,
    createdAt: T0, updatedAt: T0, ...over,
  };
  // 沒列瑕疵的範例視為賣家已勾「無已知瑕疵」
  if (over.noKnownDefects === undefined) l.noKnownDefects = l.defects.length === 0;
  return l;
}

let seq = 0;
function demo(
  id: string, sellerId: string, title: string, author: string, edition: string, priceTwd: number,
  department: string, courseName: string, teacherName: string, academicYear: number, semester: Semester,
  over: Partial<Listing> = {},
): Listing {
  seq += 1;
  const t = `2026-11-${String(10 + (seq % 18)).padStart(2, '0')}T08:00:00.000Z`;
  return base({
    id, sellerId, title, author, edition, priceTwd,
    description: 'Demo listing for browsing by department.',
    courseUses: [{ id: `cu-demo-${seq}`, department, teacherName, courseName, academicYear, semester, edition, sourceType: 'demo', sourceNote: DEMO_NOTE }],
    createdAt: t, updatedAt: t,
    ...over,
  });
}

const { wayne: _wayne, princess, doris, alex } = DEMO_PEOPLE;

/** 依科系陳列用的示範商品（全部 sourceType: demo）。 */
export const DEMO_SHELF_LISTINGS: readonly Listing[] = [
  demo('demo-econ-micro', alex, 'Intermediate Microeconomics', 'Hal R. Varian', '9th edition', 750, 'econ', '個體經濟學', T_WANG, 114, 'second'),
  demo('demo-econ-macro', princess, 'Macroeconomics', 'N. Gregory Mankiw', '10th edition', 680, 'econ', '總體經濟學', T_WANG, 115, 'first', { tradeStatus: 'reserved' }),
  demo('demo-econ-calc', doris, 'Calculus: Early Transcendentals', 'James Stewart', '9th edition', 850, 'econ', '微積分', T_CHEN, 114, 'first'),
  demo('demo-econ-stat', alex, 'Statistics for Business and Economics', 'Anderson, Sweeney, Williams', '14th edition', 720, 'econ', '統計學', '', 115, 'first'),
  demo('demo-mis-db', princess, 'Database System Concepts', 'Silberschatz, Korth, Sudarshan', '7th edition', 900, 'mis', '資料庫管理', T_CHANG, 115, 'first', {
    chapterDisclosure: 'partial', totalChapters: 6,
    chapterConditions: [ch(1, 'Introduction'), ch(2, 'Relational Model', { highlighting: 'some' }), ch(3, 'Introduction to SQL', { exercises: 'partial', noteText: 'SQL practice answered in pencil.' })],
  }),
  demo('demo-mis-sad', alex, 'Systems Analysis and Design', 'Kendall & Kendall', '10th edition', 600, 'mis', '系統分析與設計', '', 114, 'second', { tradeStatus: 'sold' }),
  demo('demo-mis-ds', doris, 'Data Structures and Algorithm Analysis in C++', 'Mark Allen Weiss', '4th edition', 700, 'mis', '資料結構', T_CHANG, 115, 'second'),
  demo('demo-mis-mis', princess, 'Management Information Systems', 'Laudon & Laudon', '16th edition', 650, 'mis', '資訊管理', T_CHEN, 115, 'first'),
  demo('demo-mis-py', alex, 'Python Crash Course', 'Eric Matthes', '3rd edition', 400, 'mis', '程式設計', '', 114, 'first'),
  demo('demo-mis-elective', princess, 'Python for Data Analysis', 'Wes McKinney', '3rd edition', 480, 'mis', 'Python 資料分析（賣家填報選修）', '', 115, 'second'),
  demo('demo-acct-ia', alex, 'Intermediate Accounting: IFRS Edition', 'Kieso, Weygandt, Warfield', '4th edition', 1200, 'acct', '中級會計學（一）', T_WANG, 115, 'first'),
  demo('demo-acct-cost', princess, 'Cost Accounting: A Managerial Emphasis', 'Horngren, Datar, Rajan', '16th edition', 950, 'acct', '成本管理會計（一）', '', 114, 'second', { tradeStatus: 'reserved' }),
  demo('demo-stat-math', doris, 'Mathematical Statistics with Applications', 'Wackerly, Mendenhall, Scheaffer', '7th edition', 800, 'stat', '數理統計學', T_CHEN, 115, 'first'),
  demo('demo-stat-la', alex, 'Linear Algebra and Its Applications', 'David C. Lay', '6th edition', 550, 'stat', '線性代數', '', 114, 'second'),
  demo('demo-psy-gen', princess, 'Psychology', 'Myers & DeWall', '13th edition', 900, 'psy', '普通心理學', T_CHANG, 115, 'first'),
  demo('demo-psy-dev', alex, 'Life-Span Development', 'John W. Santrock', '18th edition', 700, 'psy', '發展心理學', '', 114, 'second'),
  demo('demo-psy-stat', doris, 'Statistics for the Behavioral Sciences', 'Gravetter & Wallnau', '10th edition', 650, 'psy', '心理及教育統計學', T_CHEN, 115, 'first', { tradeStatus: 'sold' }),
  demo('demo-fin-corp', princess, 'Corporate Finance', 'Berk & DeMarzo', '5th edition', 980, 'fin', '財務管理（賣家填報）', '', 115, 'first'),
];

/** Figma 範例商品＋測試情境商品 */
export const DEMO_LISTINGS: readonly Listing[] = [
  base({
    id: 'stub-econ-8-doris', sellerId: doris,
    title: 'Foundation of Economics', author: 'Demo Author', edition: '8th edition', priceTwd: 1000,
    description: 'Clean study copy. Highlights in chapter 3, solved exercises in chapter 5, margin notes in chapter 8.',
    courseUses: [
      { id: 'cu-1', teacherName: DEMO_TEACHER_A, department: 'econ', courseName: COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: 'Seller says this edition was listed on the course syllabus.' },
    ],
    chapterDisclosure: 'complete', totalChapters: 10,
    chapterConditions: ECON_CHAPTERS.map((t, i) => {
      const n = i + 1;
      if (n === 3) return ch(n, t, { highlighting: 'some', noteText: 'Yellow highlighter on key definitions, about 6 pages.' });
      if (n === 5) return ch(n, t, { exercises: 'completed', noteText: 'All end-of-chapter problems answered in pencil.' });
      if (n === 8) return ch(n, t, { notes: 'heavy', noteText: 'Dense margin notes summarising the lecture examples.' });
      return ch(n, t);
    }),
  }),
  base({
    id: 'stub-econ-8-alex', sellerId: alex,
    title: 'Foundation of Economics', author: 'Demo Author', edition: '8th edition', priceTwd: 980, tradeStatus: 'reserved',
    description: 'Same edition, a bit worn on the cover.',
    courseUses: [
      { id: 'cu-2', teacherName: DEMO_TEACHER_A, department: 'econ', courseName: COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
      { id: 'cu-3', teacherName: DEMO_TEACHER_A, department: 'econ', courseName: COURSE_ECON, academicYear: 114, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: 'Bought for this class last year.' },
    ],
    chapterDisclosure: 'partial', totalChapters: 10,
    chapterConditions: [ch(1, ECON_CHAPTERS[0], { highlighting: 'heavy' }), ch(2, ECON_CHAPTERS[1]), ch(4, ECON_CHAPTERS[3], { exercises: 'partial' })],
    defects: ['Cover corner bent'],
  }),
  base({
    id: 'stub-econ-8-trap', sellerId: princess,
    title: 'Foundation of Economics', author: 'Demo Author', edition: '8th edition', priceTwd: 900,
    description: 'Used for two different classes.',
    courseUses: [
      { id: 'cu-4', teacherName: DEMO_TEACHER_A, department: 'econ', courseName: COURSE_ECON, academicYear: 114, semester: 'second', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
      { id: 'cu-5', teacherName: DEMO_TEACHER_B, department: 'econ', courseName: COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
  }),
  base({
    id: 'stub-econ-9-alex', sellerId: alex,
    title: 'Foundation of Economics', author: 'Demo Author', edition: '9th edition', priceTwd: 1150,
    courseUses: [
      { id: 'cu-6', teacherName: DEMO_TEACHER_B, department: 'econ', courseName: COURSE_ECON, academicYear: 115, semester: 'second', edition: '9th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
  }),
  base({
    id: 'stub-acc-4-doris', sellerId: doris,
    title: 'Financial Accounting with IFRS', author: 'Demo Author', edition: '4th edition', priceTwd: 900, tradeStatus: 'sold',
    description: 'All chapters and practice questions included.',
    courseUses: [
      { id: 'cu-7', teacherName: DEMO_TEACHER_B, department: 'acct', courseName: COURSE_ACC, academicYear: 114, semester: 'first', edition: '4th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
    chapterDisclosure: 'partial', totalChapters: 12,
    chapterConditions: [ch(1, 'The Accounting Environment', { notes: 'some', noteText: 'Short notes on the first 3 pages.' }), ch(2, 'Recording Transactions', { exercises: 'partial' })],
    defects: ['Name written on first page'],
  }),
  base({
    id: 'stub-calculus-legacy', sellerId: princess,
    title: 'Business Calculus', author: '', edition: '14th edition', priceTwd: 300,
    description: 'Older demo listing: teacher was not recorded.',
    courseUses: [
      { id: 'cu-8', teacherName: '', courseName: 'Calculus (demo)', academicYear: 114, semester: 'second', edition: '14th edition', sourceType: 'demo', sourceNote: 'Legacy demo data; teacher not provided.' },
    ],
  }),
  ...DEMO_SHELF_LISTINGS,
  base({
    id: 'stub-draft-pending', sellerId: doris,
    title: 'Foundation of Economics', edition: '8th edition', priceTwd: 10, publicationStatus: 'pendingPayment',
    courseUses: [
      { id: 'cu-9', teacherName: DEMO_TEACHER_A, department: 'econ', courseName: COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
  }),
];

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** catalog 的種子 */
export function getSeedListings(): Listing[] {
  return clone([...DEMO_LISTINGS]);
}

const at = (min: number) => new Date(Date.parse('2026-12-01T06:00:00.000Z') + min * 60000).toISOString();

/** chat 的種子：Princess 向 Doris 詢問 Foundation of Economics；Doris 向 Alex 詢問保留中的 8th edition */
export function getSeedConversations(): Conversation[] {
  return [
    { id: 'stub-conv-princess-doris', listingId: 'stub-econ-8-doris', buyerId: princess, sellerId: doris, createdAt: at(0) },
    { id: 'stub-conv-doris-alex', listingId: 'stub-econ-8-alex', buyerId: doris, sellerId: alex, createdAt: at(30) },
  ];
}

export function getSeedMessages(): Message[] {
  const m = (conversationId: string, senderId: string, text: string, min: number): Message => ({ id: `stub-msg-${conversationId}-${min}`, conversationId, senderId, text, createdAt: at(min) });
  return [
    m('stub-conv-princess-doris', princess, 'Hi! Is this book still available? Which chapters have notes?', 1),
    m('stub-conv-princess-doris', doris, 'Yes! Highlights in ch. 3, answers in ch. 5 and notes in ch. 8. The rest is clean.', 4),
    m('stub-conv-princess-doris', princess, 'Great. Can we meet at the library tomorrow?', 6),
    m('stub-conv-doris-alex', doris, 'Is the 8th edition still available?', 31),
    m('stub-conv-doris-alex', alex, 'It is reserved for someone right now, but I can tell you if it frees up.', 35),
  ];
}
