// 自檢：fixtures 一致性、發布驗證規則、交易狀態、路徑、storage 行為。
import { FIXTURE_IDS, getDemoConversations, getDemoListings, getDemoMessages, getDemoUsers } from '../src/fixtures';
import { validateForPublish, collectPublishIssues } from '../src/services/listingValidation';
import { createStorage, createMemoryBackend } from '../src/services/storage';
import { canTransitionTradeStatus, paths, type Listing, type SearchQuery } from '../src/contracts';

import { createChecker } from './harness';

const { check, summary } = createChecker('basic');

export async function run() {

const users = getDemoUsers();
const listings = getDemoListings();
const convs = getDemoConversations();
const msgs = getDemoMessages();
const L = FIXTURE_IDS.listings;

// ID 唯一
const ids = [...users.map((u) => u.id), ...listings.map((l) => l.id), ...convs.map((c) => c.id), ...msgs.map((m) => m.id)];
check('unique ids', new Set(ids).size === ids.length);
const cuIds = listings.flatMap((l) => l.courseUses.map((c) => c.id));
check('unique courseUse ids', new Set(cuIds).size === cuIds.length);
check('fixture ids all present', Object.values(L).every((id) => listings.some((l) => l.id === id)));

// published/pending 必須通過驗證；草稿不完整必須不通過
for (const l of listings) {
  const r = validateForPublish(l);
  if (l.publicationStatus === 'draft') check(`draft fails validation ${l.id}`, !r.ok);
  else check(`valid ${l.id}`, r.ok, collectPublishIssues(l));
}

// 覆蓋需求
check('two teachers', new Set(listings.flatMap((l) => l.courseUses.map((c) => c.teacherName))).size >= 2);
check('two courses', new Set(listings.flatMap((l) => l.courseUses.map((c) => c.courseName))).size >= 2);
check('two years', new Set(listings.flatMap((l) => l.courseUses.map((c) => c.academicYear))).size >= 2);
check('both semesters', new Set(listings.flatMap((l) => l.courseUses.map((c) => c.semester))).size >= 2);
const pub = listings.filter((l) => l.publicationStatus === 'published');
check('three trade statuses', new Set(pub.map((l) => l.tradeStatus)).size === 3);
check('same book diff sellers', pub.some((a) => pub.some((b) => a.title === b.title && a.edition === b.edition && a.sellerId !== b.sellerId)));
check('all disclosures', new Set(pub.map((l) => l.chapterDisclosure)).size === 3);
const showcase = listings.find((l) => l.id === L.accounting14SellerA)!;
const ch = (n: number) => showcase.chapterConditions.find((c) => c.chapterNumber === n)!;
check('ch3 highlighting', ch(3).highlighting !== 'none');
check('ch5 exercises completed', ch(5).exercises === 'completed');
check('ch8 notes', ch(8).notes !== 'none');
check('editions consistent', listings.every((l) => l.courseUses.every((c) => c.edition === l.edition)));
check('demo source only', listings.every((l) => l.courseUses.every((c) => c.sourceType === 'demo')));
check('users verified+unverified', users.some((u) => u.verificationStatus === 'demoVerified') && users.some((u) => u.verificationStatus === 'unverified'));
check('example.com emails', users.every((u) => u.email.endsWith('@example.com')));
check('conv refs', convs.every((c) => listings.some((l) => l.id === c.listingId && l.sellerId === c.sellerId)));
check('msg refs', msgs.every((m) => convs.some((c) => c.id === m.conversationId && (c.buyerId === m.senderId || c.sellerId === m.senderId))));

// 搜尋陷阱語意（參考實作，catalog 之後照此規則）
function matches(l: Listing, q: SearchQuery) {
  return l.courseUses.some(
    (c) =>
      (!q.teacherName || c.teacherName === q.teacherName) &&
      (!q.academicYear || c.academicYear === q.academicYear) &&
      (!q.semester || c.semester === q.semester),
  );
}
check('trap: 王示範+115 not matching acc14-a', !matches(showcase, { teacherName: '王示範', academicYear: 115 }));
check('trap: 陳範例+115 matches acc14-a', matches(showcase, { teacherName: '陳範例', academicYear: 115 }));

// 驗證規則個案
const bad: Listing = {
  ...showcase,
  title: '   ',
  priceTwd: 1.5,
  courseUses: [{ ...showcase.courseUses[0], academicYear: 2025, edition: '第13版' }],
  chapterConditions: [...showcase.chapterConditions, { ...showcase.chapterConditions[0] }],
  noKnownDefects: true,
};
const fields = collectPublishIssues(bad).map((i) => i.field);
for (const f of ['title', 'priceTwd', 'courseUses.0.academicYear', 'courseUses.0.edition', 'chapterConditions.10.chapterNumber', 'defects'])
  check(`issue ${f}`, fields.includes(f), fields);
const incomplete = { ...showcase, chapterConditions: showcase.chapterConditions.filter((c) => c.chapterNumber !== 7) };
check('complete missing ch7', collectPublishIssues(incomplete).some((i) => i.message.includes('第 7 章')));
check('partial needs a chapter', !validateForPublish({ ...showcase, chapterDisclosure: 'partial', chapterConditions: [] }).ok);
check('unknown with none ok', validateForPublish({ ...showcase, chapterDisclosure: 'unknown', chapterConditions: [], totalChapters: null }).ok);
check('emoji length', validateForPublish({ ...showcase, title: '📚'.repeat(200) }).ok && !validateForPublish({ ...showcase, title: '📚'.repeat(201) }).ok);

// 交易狀態
check('sold terminal', !canTransitionTradeStatus('sold', 'available') && !canTransitionTradeStatus('sold', 'reserved'));
check('reserved->available', canTransitionTradeStatus('reserved', 'available'));
check('paths', paths.bookDetail('a b') === '/books/a%20b' && paths.verify('/books/x') === '/verify?returnTo=%2Fbooks%2Fx');

// storage
const backend = createMemoryBackend();
const cat = createStorage('catalog', { backend });
const chat = createStorage('chat', { backend });
const s1 = cat.seedIfMissing('listings', () => [1]);
check('seed first', s1.ok && s1.data.seeded);
cat.write('listings', [1, 2]);
const s2 = cat.seedIfMissing('listings', () => [1]);
check('seed no overwrite', s2.ok && !s2.data.seeded && JSON.stringify(s2.data.value) === '[1,2]');
chat.write('x', 'y');
backend.setItem('rebook:v1:catalog:broken', '{not json');
const br = cat.read('broken');
check('corrupt -> STORAGE_ERROR', !br.ok && br.error.code === 'STORAGE_ERROR');
cat.resetNamespace();
const after = cat.read('listings');
check('reset clears own ns', after.ok && after.data === null);
const other = chat.read<string>('x');
check('reset keeps other ns', other.ok && other.data === 'y');
check('memory not persistent', !cat.isPersistent);
const fallback = createStorage('ui');
check('no localStorage falls back', !fallback.isPersistent && fallback.write('k', 1).ok);
return summary();
}

