import type { PageDeps } from '../../contracts';
import { PageHeader } from '../../ui';
import { useLang } from '../../i18n';
import { goBack } from './nav';

/**
 * 隱私權說明（4 號，2026-12-03；12-04 加入密碼登入與共用資料）。內容依目前程式實際的資料處理撰寫；資料處理方式改變時要一起更新。
 * 這是課程專題的示範網站，不是政大官方服務。文字較長，所以中英文各寫一份，不放進 t() 字典。
 */
const UPDATED = '2026-12-04';

type Section = { h: string; p: string[] };
const CONTENT: Record<'zh-Hant' | 'en', { intro: string; updated: string; sections: Section[] }> = {
  'zh-Hant': {
    intro: 'ReBook NCCU 是政大學生的課程專題示範網站，不是政大官方服務。這份說明告訴你我們會用到哪些資料、存在哪裡，以及怎麼刪除。',
    updated: `最後更新：${UPDATED}`,
    sections: [
      { h: '我們會用到的資料', p: [
        '政大 Google 信箱：第一次登入（或忘記密碼）時寄送驗證碼，確認你能收取這個信箱的郵件，並建立登入狀態。其他同學看不到你的信箱。',
        '密碼：驗證完信箱後由你自己設定，之後用「信箱＋密碼」登入。密碼只用來確認是你本人登入，以及修改密碼前確認原密碼。',
        '顯示名稱、科系與興趣偏好：讓買賣雙方知道在跟誰聊天，並推薦適合的書。請填名字，不要填學號。',
        '你刊登的書籍資料與照片、聊天訊息、收藏、通知與已讀紀錄。',
      ] },
      { h: '資料存在哪裡', p: [
        '信箱、顯示名稱與密碼由登入服務（Supabase）保存。密碼只以雜湊（無法還原成原文）的形式保存，我們和其他使用者都看不到你的密碼；網站畫面也不會顯示密碼內容。',
        '用政大信箱登入時，你刊登的書（已發布的大家看得到，草稿只有你看得到）、你參與的對話與訊息會存到 Supabase 資料庫，讓其他登入的政大同學看到你的書、收到你的訊息。對話只有買賣雙方看得到。',
        '你的瀏覽器會保存登入狀態、近期的驗證紀錄、上次用密碼登入的信箱（方便下次填寫，不含密碼），以及收藏、通知、已讀紀錄與科系偏好。',
        '示範帳號的資料只存在這個瀏覽器，不會上傳。',
      ] },
      { h: '付款', p: [
        '上架費是課堂模擬，不會真的扣款。練習刷卡表單只接受測試卡號；持卡人、卡號、到期日、安全碼與帳單地址只留在頁面上，不會儲存或送出，瀏覽器只保存模擬訂單與結果。請勿輸入真實卡片資料。',
      ] },
      { h: '保護你的帳號', p: [
        '請設定只用在這裡的密碼，不要跟其他網站共用。修改密碼時要先輸入原密碼。',
        '忘記密碼時，用信箱驗證碼登入，10 分鐘內可以不輸入原密碼直接設定新密碼。',
      ] },
      { h: '我們不會做的事', p: [
        '不販售或出租你的資料，不用於廣告，也不會把信箱或密碼公開給其他使用者。',
      ] },
      { h: '刪除資料', p: [
        '「我的頁面」可以登出。清除這個網站的瀏覽器資料，會刪除存在這個瀏覽器的收藏、通知、已讀紀錄、偏好與模擬訂單。',
        '存在 Supabase 的帳號、密碼、刊登的書與訊息，網站上目前沒有刪除功能；若要刪除，請聯絡課程專題團隊。',
      ] },
    ],
  },
  en: {
    intro: 'ReBook NCCU is a course project demo built by NCCU students. It is not an official NCCU service. This notice explains what data we use, where it is stored and how to delete it.',
    updated: `Last updated: ${UPDATED}`,
    sections: [
      { h: 'Data we use', p: [
        'Your NCCU Google email: the first time you sign in (or if you forget your password) we send a code to confirm you can access that mailbox and keep you signed in. Other students can’t see your email.',
        'Your password: you set it after verifying your email, then sign in with email and password. It is used only to confirm it’s you, and to check your current password before you change it.',
        'Display name, department and interests: so buyers and sellers know who they’re talking to, and to suggest books. Use your name, not your student ID.',
        'The books and photos you list, chat messages, favorites, notifications and read status.',
      ] },
      { h: 'Where it is stored', p: [
        'Your email, display name and password are kept by the sign-in service (Supabase). The password is stored only as a hash that can’t be turned back into the original, so neither we nor other users can see it, and the site never shows it.',
        'When you sign in with your NCCU email, the books you list (published ones are visible to everyone signed in; drafts only to you) and the chats you take part in are stored in the Supabase database, so other signed-in NCCU students can see your books and receive your messages. Only the buyer and seller can see a chat.',
        'Your browser keeps the sign-in session, recent verification records, the email you last signed in with by password (to prefill it — never the password), plus favorites, notifications, read status and department preferences.',
        'Data for demo accounts stays in this browser and is never uploaded.',
      ] },
      { h: 'Payments', p: [
        'The listing fee is a classroom simulation — no money is charged. The practice card form only accepts test card numbers; the cardholder name, card number, expiry date, security code and billing address stay on the page and are never saved or sent. Only the simulated order and its outcome are stored in the browser. Never enter a real card.',
      ] },
      { h: 'Keeping your account safe', p: [
        'Use a password you don’t use on any other site. Changing your password requires your current password.',
        'If you forget it, sign in with an email code; for the next 10 minutes you can set a new password without the old one.',
      ] },
      { h: 'What we don’t do', p: [
        'We don’t sell or rent your data, use it for advertising, or show your email or password to other users.',
      ] },
      { h: 'Deleting your data', p: [
        'You can sign out from My profile. Clearing this site’s browser data deletes the favorites, notifications, read status, preferences and mock orders stored in this browser.',
        'Your account, password, listed books and messages in Supabase can’t be deleted on the site yet. To delete them, contact the course project team.',
      ] },
    ],
  },
};

export function PrivacyPage({ navigate }: PageDeps) {
  const lang = useLang();
  const c = CONTENT[lang];
  return (
    <div className="buyer-page buyer-privacy">
      <PageHeader title="Privacy notice" onBack={() => goBack(navigate, '/')} />
      <p>{c.intro}</p>
      {c.sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          <ul>{s.p.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      ))}
      <p className="buyer-hint">{c.updated}</p>
    </div>
  );
}
