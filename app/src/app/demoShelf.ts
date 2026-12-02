/**
 * 依科系陳列用的示範商品（4 號補充，不放進 5 號 fixtures，避免改動 5 號自檢的筆數）。
 * App 組合 catalog 時以 seedListings 一併寫入：5 號示範資料＋本檔。
 *
 * 全部 sourceType: demo；老師皆虛構；課名取自政大公開課程資料（reference/nccu.ts）以便依科系陳列，
 * 但「哪本書對應哪門課」是示範資料，不代表政大或任何老師的指定用書。書名／作者為公開出版品。
 */
import type { ChapterCondition, Listing, Semester } from '../contracts';
import { FIXTURE_IDS, getDemoListings } from '../fixtures';

const U = FIXTURE_IDS.users;
const DEMO_NOTE = '示範資料，非政大或老師官方指定用書';
const T_WANG = '王示範';
const T_CHEN = '陳範例';
const T_CHANG = '張虛擬（虛構）';

function ch(n: number, title: string, over: Partial<ChapterCondition> = {}): ChapterCondition {
  return { chapterNumber: n, chapterTitle: title, highlighting: 'none', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [], ...over };
}

let seq = 0;
function demo(
  id: string, sellerId: string, title: string, author: string, edition: string, priceTwd: number,
  department: string, courseName: string, teacherName: string, academicYear: number, semester: Semester,
  over: Partial<Listing> = {},
): Listing {
  seq += 1;
  const t = `2026-11-${String(10 + (seq % 18)).padStart(2, '0')}T08:00:00.000Z`;
  return {
    id, sellerId, title, author, edition, priceTwd,
    description: '依科系陳列的示範商品。',
    coverUrl: null,
    courseUses: [{ id: `cu-shelf-${seq}`, department, teacherName, courseName, academicYear, semester, edition, sourceType: 'demo', sourceNote: DEMO_NOTE }],
    chapterConditions: [], chapterDisclosure: 'unknown', totalChapters: null,
    defects: [], noKnownDefects: true,
    tradeStatus: 'available', publicationStatus: 'published', revision: 1,
    createdAt: t, updatedAt: t,
    ...over,
  };
}

export const DEMO_SHELF_LISTINGS: readonly Listing[] = [
  demo('demo-econ-micro', U.sellerA, 'Intermediate Microeconomics', 'Hal R. Varian', '9th edition', 750, 'econ', '個體經濟學', T_WANG, 114, 'second'),
  demo('demo-econ-macro', U.sellerB, 'Macroeconomics', 'N. Gregory Mankiw', '10th edition', 680, 'econ', '總體經濟學', T_WANG, 115, 'first', { tradeStatus: 'reserved' }),
  demo('demo-econ-calc', U.buyer, 'Calculus: Early Transcendentals', 'James Stewart', '9th edition', 850, 'econ', '微積分', T_CHEN, 114, 'first'),
  demo('demo-econ-stat', U.sellerA, 'Statistics for Business and Economics', 'Anderson, Sweeney, Williams', '14th edition', 720, 'econ', '統計學', T_CHANG, 115, 'first'),
  demo('demo-mis-db', U.sellerB, 'Database System Concepts', 'Silberschatz, Korth, Sudarshan', '7th edition', 900, 'mis', '資料庫管理', T_CHANG, 115, 'first', {
    chapterDisclosure: 'partial', totalChapters: 6,
    chapterConditions: [ch(1, 'Introduction'), ch(2, 'Relational Model', { highlighting: 'some' }), ch(3, 'Introduction to SQL', { exercises: 'partial', noteText: 'SQL 練習題用鉛筆作答' })],
  }),
  demo('demo-mis-sad', U.sellerA, 'Systems Analysis and Design', 'Kendall & Kendall', '10th edition', 600, 'mis', '系統分析與設計', T_WANG, 114, 'second', { tradeStatus: 'sold' }),
  demo('demo-mis-ds', U.buyer, 'Data Structures and Algorithm Analysis in C++', 'Mark Allen Weiss', '4th edition', 700, 'mis', '資料結構', T_CHANG, 115, 'second'),
  demo('demo-mis-mis', U.sellerB, 'Management Information Systems', 'Laudon & Laudon', '16th edition', 650, 'mis', '資訊管理', T_CHEN, 115, 'first'),
  demo('demo-mis-py', U.sellerA, 'Python Crash Course', 'Eric Matthes', '3rd edition', 400, 'mis', '程式設計', T_CHEN, 114, 'first'),
  demo('demo-mis-elective', U.sellerB, 'Python for Data Analysis', 'Wes McKinney', '3rd edition', 480, 'mis', 'Python 資料分析', T_CHANG, 115, 'second'),
  demo('demo-acct-ia', U.sellerA, 'Intermediate Accounting: IFRS Edition', 'Kieso, Weygandt, Warfield', '4th edition', 1200, 'acct', '中級會計學（一）', T_WANG, 115, 'first'),
  demo('demo-acct-cost', U.sellerB, 'Cost Accounting: A Managerial Emphasis', 'Horngren, Datar, Rajan', '16th edition', 950, 'acct', '成本管理會計（一）', T_CHEN, 114, 'second', { tradeStatus: 'reserved' }),
  demo('demo-stat-math', U.buyer, 'Mathematical Statistics with Applications', 'Wackerly, Mendenhall, Scheaffer', '7th edition', 800, 'stat', '數理統計學', T_CHEN, 115, 'first'),
  demo('demo-stat-la', U.sellerA, 'Linear Algebra and Its Applications', 'David C. Lay', '6th edition', 550, 'stat', '線性代數', T_WANG, 114, 'second'),
  demo('demo-psy-gen', U.sellerB, 'Psychology', 'Myers & DeWall', '13th edition', 900, 'psy', '普通心理學', T_CHANG, 115, 'first'),
  demo('demo-psy-dev', U.sellerA, 'Life-Span Development', 'John W. Santrock', '18th edition', 700, 'psy', '發展心理學', T_CHEN, 114, 'second'),
  demo('demo-psy-stat', U.buyer, 'Statistics for the Behavioral Sciences', 'Gravetter & Wallnau', '10th edition', 650, 'psy', '心理及教育統計學', T_CHEN, 115, 'first', { tradeStatus: 'sold' }),
  demo('demo-fin-corp', U.sellerB, 'Corporate Finance', 'Berk & DeMarzo', '5th edition', 980, 'fin', '財務管理', T_WANG, 115, 'first'),
];

/** catalog 的種子：5 號示範資料＋依科系陳列的示範書 */
export function getSeedListings(): Listing[] {
  return [...getDemoListings(), ...JSON.parse(JSON.stringify(DEMO_SHELF_LISTINGS)) as Listing[]];
}
