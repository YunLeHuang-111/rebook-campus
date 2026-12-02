/**
 * 執行 5 號全部自檢：npx -y tsx app/checks/run-all.ts
 * 任何一項失敗時以非零狀態結束。
 */
import { run as runBasic } from './basic.check';
import { run as runCatalog } from './catalog.check';
import { run as runChat } from './chat.check';

async function main() {
  const results = [await runBasic(), await runCatalog(), await runChat()];
  const fails = results.reduce((n, r) => n + r.fails, 0);
  const passes = results.reduce((n, r) => n + r.passes, 0);
  console.log(`total: ${passes} passed, ${fails} failed`);
  if (fails) throw new Error(`${fails} 項自檢失敗`);
}

main();
