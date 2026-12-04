import { LANGS, setLang, useLang } from '../i18n';

/**
 * 介面語言切換（放在「我的頁面」）。標題固定寫「語言 · Language」，看不懂目前語言的人也找得到。
 * 選項用各自的語言顯示（繁體中文／English），並標上 lang 讓螢幕閱讀器念對。
 */
export function LanguageSetting() {
  const lang = useLang();
  return (
    <section className="rb-lang-setting" aria-labelledby="lang-setting-title">
      <h2 id="lang-setting-title" className="rb-lang-setting__title"><span lang="zh-Hant">語言</span> · <span lang="en">Language</span></h2>
      <div className="rb-lang-setting__options" role="radiogroup" aria-labelledby="lang-setting-title">
        {LANGS.map((l) => (
          <button
            key={l.value} type="button" role="radio" lang={l.value} aria-checked={lang === l.value}
            className={`rb-lang-setting__option${lang === l.value ? ' is-active' : ''}`}
            onClick={() => setLang(l.value)}
          >{l.label}</button>
        ))}
      </div>
    </section>
  );
}

/** 精簡版（登入頁右上角）：「中｜EN」兩個按鈕，群組名稱固定寫「語言 · Language」 */
export function LanguageToggle() {
  const lang = useLang();
  return (
    <div className="rb-lang-toggle" role="radiogroup" aria-label="語言 · Language">
      {LANGS.map((l) => (
        <button
          key={l.value} type="button" role="radio" lang={l.value} aria-checked={lang === l.value} aria-label={l.label}
          className={`rb-lang-toggle__option${lang === l.value ? ' is-active' : ''}`}
          onClick={() => setLang(l.value)}
        >{l.short}</button>
      ))}
    </div>
  );
}
