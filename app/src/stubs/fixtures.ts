/**
 * STUB fixtures — 4 號暫用，只為買家頁自測；正式資料由 5 號 app/src/fixtures/ 提供。
 * 老師、賣家皆虛構；課名取自政大公開課程地圖（reference/nccu.ts）以便依科系陳列，
 * 但「哪本書對應哪門課」是示範資料，不代表政大或任何老師的指定用書。書名／作者為公開出版品。
 *
 * 刻意涵蓋的測試情境（對應 TEST_PLAN T01–T03、T08、T11）：
 * - 兩位老師、兩門課、114／115 兩學年、上／下學期、8th／9th 兩版次
 * - 同書不同賣家（stub-econ-8-doris vs stub-econ-8-alex）
 * - 三種交易狀態
 * - 第3章劃記、第5章已作答、第8章筆記（stub-econ-8-doris，complete）
 * - partial／unknown 揭露
 * - 「拼湊陷阱」stub-econ-8-trap：老師甲 114 下 ＋ 老師乙 115 上；搜「老師甲＋115＋上」不得命中
 * - 舊示範資料：老師、科系未提供（stub-calculus-legacy）
 * - 未發布草稿（stub-draft-pending）不得出現在搜尋
 */
import type { ChapterCondition, Listing, User } from '../contracts';

export const STUB_TEACHER_A = '林虛構';
export const STUB_TEACHER_B = '歐陽示範長名老師（虛構）';
export const STUB_COURSE_ECON = '經濟學';
export const STUB_COURSE_ACC = '中級會計學（一）';

export const STUB_USERS: User[] = [
  { id: 'stub-user-wayne', displayName: 'Wayne Huang', email: 'wayne@example.test', verificationStatus: 'unverified' },
  { id: 'stub-user-princess', displayName: 'Princess Chen', email: 'princess@example.test', verificationStatus: 'demoVerified' },
  { id: 'stub-user-doris', displayName: 'Doris Huang', email: 'doris@example.test', verificationStatus: 'demoVerified' },
  { id: 'stub-user-alex', displayName: 'Alex Chen', email: 'alex@example.test', verificationStatus: 'demoVerified' },
];

const T0 = '2026-11-20T09:00:00.000Z';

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
  return {
    author: '', description: '', coverUrl: '', courseUses: [], chapterConditions: [], chapterDisclosure: 'unknown',
    totalChapters: null, defects: [], tradeStatus: 'available', publicationStatus: 'published', revision: 1,
    createdAt: T0, updatedAt: T0, ...over,
  };
}


const DEMO_NOTE = 'Demo data — not an official NCCU book list.';
const T_WANG = '王示範（虛構）';
const T_CHEN = '陳範例（虛構）';
const T_CHANG = '張虛擬（虛構）';

let demoSeq = 0;
function demo(
  id: string, sellerId: string, title: string, author: string, edition: string, priceTwd: number,
  department: string, courseName: string, teacherName: string, academicYear: number, semester: 'first' | 'second',
  over: Partial<Listing> = {},
): Listing {
  demoSeq += 1;
  const seller = STUB_USERS.find((u) => u.id === sellerId)!;
  return base({
    id, sellerId, sellerDisplayName: seller.displayName, title, author, edition, priceTwd,
    description: 'Demo listing for browsing by department.',
    courseUses: [{ id: `cu-demo-${demoSeq}`, department, teacherName, courseName, academicYear, semester, edition, sourceType: 'demo', sourceNote: DEMO_NOTE }],
    defects: ['No known defects'],
    createdAt: `2026-11-${String(10 + (demoSeq % 18)).padStart(2, '0')}T08:00:00.000Z`,
    updatedAt: `2026-11-${String(10 + (demoSeq % 18)).padStart(2, '0')}T08:00:00.000Z`,
    ...over,
  });
}

/** 依科系陳列用的示範商品（全部 sourceType: demo）。 */
export const STUB_DEMO_SHELF: Listing[] = [
  demo('demo-econ-micro', 'stub-user-alex', 'Intermediate Microeconomics', 'Hal R. Varian', '9th edition', 750, 'econ', '個體經濟學', T_WANG, 114, 'second'),
  demo('demo-econ-macro', 'stub-user-princess', 'Macroeconomics', 'N. Gregory Mankiw', '10th edition', 680, 'econ', '總體經濟學', T_WANG, 115, 'first', { tradeStatus: 'reserved' }),
  demo('demo-econ-calc', 'stub-user-doris', 'Calculus: Early Transcendentals', 'James Stewart', '9th edition', 850, 'econ', '微積分', T_CHEN, 114, 'first'),
  demo('demo-econ-stat', 'stub-user-alex', 'Statistics for Business and Economics', 'Anderson, Sweeney, Williams', '14th edition', 720, 'econ', '統計學', '', 115, 'first'),
  demo('demo-mis-db', 'stub-user-princess', 'Database System Concepts', 'Silberschatz, Korth, Sudarshan', '7th edition', 900, 'mis', '資料庫管理', T_CHANG, 115, 'first', {
    chapterDisclosure: 'partial', totalChapters: 6,
    chapterConditions: [ch(1, 'Introduction'), ch(2, 'Relational Model', { highlighting: 'some' }), ch(3, 'Introduction to SQL', { exercises: 'partial', noteText: 'SQL practice answered in pencil.' })],
  }),
  demo('demo-mis-sad', 'stub-user-alex', 'Systems Analysis and Design', 'Kendall & Kendall', '10th edition', 600, 'mis', '系統分析與設計', '', 114, 'second', { tradeStatus: 'sold' }),
  demo('demo-mis-ds', 'stub-user-doris', 'Data Structures and Algorithm Analysis in C++', 'Mark Allen Weiss', '4th edition', 700, 'mis', '資料結構', T_CHANG, 115, 'second'),
  demo('demo-mis-mis', 'stub-user-princess', 'Management Information Systems', 'Laudon & Laudon', '16th edition', 650, 'mis', '資訊管理', T_CHEN, 115, 'first'),
  demo('demo-mis-py', 'stub-user-alex', 'Python Crash Course', 'Eric Matthes', '3rd edition', 400, 'mis', '程式設計', '', 114, 'first'),
  demo('demo-mis-elective', 'stub-user-princess', 'Python for Data Analysis', 'Wes McKinney', '3rd edition', 480, 'mis', 'Python 資料分析（賣家填報選修）', '', 115, 'second'),
  demo('demo-acct-ia', 'stub-user-alex', 'Intermediate Accounting: IFRS Edition', 'Kieso, Weygandt, Warfield', '4th edition', 1200, 'acct', '中級會計學（一）', T_WANG, 115, 'first'),
  demo('demo-acct-cost', 'stub-user-princess', 'Cost Accounting: A Managerial Emphasis', 'Horngren, Datar, Rajan', '16th edition', 950, 'acct', '成本管理會計（一）', '', 114, 'second', { tradeStatus: 'reserved' }),
  demo('demo-stat-math', 'stub-user-doris', 'Mathematical Statistics with Applications', 'Wackerly, Mendenhall, Scheaffer', '7th edition', 800, 'stat', '數理統計學', T_CHEN, 115, 'first'),
  demo('demo-stat-la', 'stub-user-alex', 'Linear Algebra and Its Applications', 'David C. Lay', '6th edition', 550, 'stat', '線性代數', '', 114, 'second'),
  demo('demo-psy-gen', 'stub-user-princess', 'Psychology', 'Myers & DeWall', '13th edition', 900, 'psy', '普通心理學', T_CHANG, 115, 'first'),
  demo('demo-psy-dev', 'stub-user-alex', 'Life-Span Development', 'John W. Santrock', '18th edition', 700, 'psy', '發展心理學', '', 114, 'second'),
  demo('demo-psy-stat', 'stub-user-doris', 'Statistics for the Behavioral Sciences', 'Gravetter & Wallnau', '10th edition', 650, 'psy', '心理及教育統計學', T_CHEN, 115, 'first', { tradeStatus: 'sold' }),
  demo('demo-fin-corp', 'stub-user-princess', 'Corporate Finance', 'Berk & DeMarzo', '5th edition', 980, 'fin', '財務管理（賣家填報）', '', 115, 'first'),
];

export const STUB_LISTINGS: Listing[] = [
  base({
    id: 'stub-econ-8-doris', sellerId: 'stub-user-doris', sellerDisplayName: 'Doris Huang',
    title: 'Foundation of Economics', author: 'Demo Author', edition: '8th edition', priceTwd: 1000,
    description: 'Clean study copy. Highlights in chapter 3, solved exercises in chapter 5, margin notes in chapter 8.',
    courseUses: [
      { id: 'cu-1', teacherName: STUB_TEACHER_A, department: 'econ', courseName: STUB_COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: 'Seller says this edition was listed on the course syllabus.' },
    ],
    chapterDisclosure: 'complete', totalChapters: 10,
    chapterConditions: ECON_CHAPTERS.map((t, i) => {
      const n = i + 1;
      if (n === 3) return ch(n, t, { highlighting: 'some', noteText: 'Yellow highlighter on key definitions, about 6 pages.' });
      if (n === 5) return ch(n, t, { exercises: 'completed', noteText: 'All end-of-chapter problems answered in pencil.' });
      if (n === 8) return ch(n, t, { notes: 'heavy', noteText: 'Dense margin notes summarising the lecture examples.' });
      return ch(n, t);
    }),
    defects: [],
  }),
  base({
    id: 'stub-econ-8-alex', sellerId: 'stub-user-alex', sellerDisplayName: 'Alex Chen',
    title: 'Foundation of Economics', author: 'Demo Author', edition: '8th edition', priceTwd: 980, tradeStatus: 'reserved',
    description: 'Same edition, a bit worn on the cover.',
    courseUses: [
      { id: 'cu-2', teacherName: STUB_TEACHER_A, department: 'econ', courseName: STUB_COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
      { id: 'cu-3', teacherName: STUB_TEACHER_A, department: 'econ', courseName: STUB_COURSE_ECON, academicYear: 114, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: 'Bought for this class last year.' },
    ],
    chapterDisclosure: 'partial', totalChapters: 10,
    chapterConditions: [ch(1, ECON_CHAPTERS[0], { highlighting: 'heavy' }), ch(2, ECON_CHAPTERS[1]), ch(4, ECON_CHAPTERS[3], { exercises: 'partial' })],
    defects: ['Cover corner bent'],
  }),
  base({
    id: 'stub-econ-8-trap', sellerId: 'stub-user-princess', sellerDisplayName: 'Princess Chen',
    title: 'Foundation of Economics', author: 'Demo Author', edition: '8th edition', priceTwd: 900,
    description: 'Used for two different classes.',
    courseUses: [
      { id: 'cu-4', teacherName: STUB_TEACHER_A, department: 'econ', courseName: STUB_COURSE_ECON, academicYear: 114, semester: 'second', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
      { id: 'cu-5', teacherName: STUB_TEACHER_B, department: 'econ', courseName: STUB_COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
    chapterDisclosure: 'unknown', totalChapters: null, chapterConditions: [], defects: [],
  }),
  base({
    id: 'stub-econ-9-alex', sellerId: 'stub-user-alex', sellerDisplayName: 'Alex Chen',
    title: 'Foundation of Economics', author: 'Demo Author', edition: '9th edition', priceTwd: 1150,
    courseUses: [
      { id: 'cu-6', teacherName: STUB_TEACHER_B, department: 'econ', courseName: STUB_COURSE_ECON, academicYear: 115, semester: 'second', edition: '9th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
    chapterDisclosure: 'unknown', totalChapters: null, defects: [],
  }),
  base({
    id: 'stub-acc-4-doris', sellerId: 'stub-user-doris', sellerDisplayName: 'Doris Huang',
    title: 'Financial Accounting with IFRS', author: 'Demo Author', edition: '4th edition', priceTwd: 900, tradeStatus: 'sold',
    description: 'All chapters and practice questions included.',
    courseUses: [
      { id: 'cu-7', teacherName: STUB_TEACHER_B, department: 'acct', courseName: STUB_COURSE_ACC, academicYear: 114, semester: 'first', edition: '4th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
    chapterDisclosure: 'partial', totalChapters: 12,
    chapterConditions: [ch(1, 'The Accounting Environment', { notes: 'some', noteText: 'Short notes on the first 3 pages.' }), ch(2, 'Recording Transactions', { exercises: 'partial' })],
    defects: ['Name written on first page'],
  }),
  base({
    id: 'stub-calculus-legacy', sellerId: 'stub-user-princess', sellerDisplayName: 'Princess Chen',
    title: 'Business Calculus', author: '', edition: '14th edition', priceTwd: 300,
    description: 'Older demo listing: teacher was not recorded.',
    courseUses: [
      { id: 'cu-8', teacherName: '', courseName: 'Calculus (demo)', academicYear: 114, semester: 'second', edition: '14th edition', sourceType: 'demo', sourceNote: 'Legacy demo data; teacher not provided.' },
    ],
    chapterDisclosure: 'unknown', totalChapters: null, defects: [],
  }),
  ...STUB_DEMO_SHELF,
  base({
    id: 'stub-draft-pending', sellerId: 'stub-user-doris', sellerDisplayName: 'Doris Huang',
    title: 'Foundation of Economics', edition: '8th edition', priceTwd: 10, publicationStatus: 'pendingPayment',
    courseUses: [
      { id: 'cu-9', teacherName: STUB_TEACHER_A, department: 'econ', courseName: STUB_COURSE_ECON, academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '' },
    ],
  }),
];
