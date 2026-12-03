import type { PageDeps } from '../../contracts';
import { PageHeader } from '../../ui';
import { useLang } from '../../i18n';
import { goBack } from './nav';

/**
 * 隱私權說明（4 號，2026-12-03）。內容依目前程式實際的資料處理撰寫；資料處理方式改變時要一起更新。
 * 這是課程專題的示範網站，不是政大官方服務。文字較長，所以中英文各寫一份，不放進 t() 字典。
 */
const UPDATED = '2026-12-03';

type Section = { h: string; p: string[] };
const CONTENT: Record<'zh-Hant' | 'en', { intro: string; updated: string; sections: Section[] }> = {
  'zh-Hant': {
    intro: 'ReBook NCCU 是政大學生的課程專題示範網站，不是政大官方服務。這份說明告訴你我們會用到哪些資料、存在哪裡，以及怎麼刪除。',
    updated: `最後更新：${UPDATED}`,
    sections: [
      { h: '我們會用到的資料', p: [
        '政大 Google 信箱：只用來寄送驗證碼、確認你是政大學生。其他同學看不到你的信箱。',
        '顯示名稱、科系與興趣偏好：讓買賣雙方知道在跟誰聊天，並推薦適合的書。請填名字，不要填學號。',
        '你刊登的書籍資料與照片、聊天訊息、收藏、通知與已讀紀錄。',
      ] },
      { h: '資料存在哪裡', p: [
        '用政大信箱登入時，信箱與顯示名稱由登入服務（Supabase）保存。',
        '書籍、聊天、收藏、通知等示範資料存在你這個瀏覽器的本機儲存空間，換裝置或清除瀏覽器資料就不會出現。',
      ] },
      { h: '付款', p: [
        '上架費是課堂模擬，不會真的扣款。練習刷卡表單只接受測試卡號，卡號、安全碼與帳單地址不會儲存或送出。請勿輸入真實卡片資料。',
      ] },
      { h: '我們不會做的事', p: [
        '不販售或出租你的資料，不用於廣告，也不會把信箱公開給其他使用者。',
      ] },
      { h: '刪除資料', p: [
        '首頁的「重設示範資料」可以清除這個瀏覽器裡的示範資料；「我的頁面」可以登出。若要刪除登入帳號，請聯絡課程專題團隊。',
      ] },
    ],
  },
  en: {
    intro: 'ReBook NCCU is a course project demo built by NCCU students. It is not an official NCCU service. This notice explains what data we use, where it is stored and how to delete it.',
    updated: `Last updated: ${UPDATED}`,
    sections: [
      { h: 'Data we use', p: [
        'Your NCCU Google email: used only to send a verification code and confirm you are an NCCU student. Other students can’t see your email.',
        'Display name, department and interests: so buyers and sellers know who they’re talking to, and to suggest books. Use your name, not your student ID.',
        'The books and photos you list, chat messages, favorites, notifications and read status.',
      ] },
      { h: 'Where it is stored', p: [
        'When you sign in with your NCCU email, your email and display name are kept by the sign-in service (Supabase).',
        'Demo data such as books, chats, favorites and notifications is stored in this browser. It won’t appear on another device or after you clear browser data.',
      ] },
      { h: 'Payments', p: [
        'The listing fee is a classroom simulation — no money is charged. The practice card form only accepts test card numbers; card numbers, security codes and billing addresses are never saved or sent. Never enter a real card.',
      ] },
      { h: 'What we don’t do', p: [
        'We don’t sell or rent your data, use it for advertising, or show your email to other users.',
      ] },
      { h: 'Deleting your data', p: [
        '“Reset demo data” on the home page clears demo data in this browser, and you can sign out from My profile. To delete your sign-in account, contact the course project team.',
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
