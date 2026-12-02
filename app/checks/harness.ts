/**
 * 極簡自檢框架（5 號）。不依賴測試套件，避免動到 4 維護的 package.json。
 * 4 的 shell 建好並選定測試工具（例如 Vitest）後，可把這些案例搬過去。
 */
export interface CheckSummary {
  suite: string;
  passes: number;
  fails: number;
}

export function createChecker(suite: string) {
  let passes = 0;
  let fails = 0;
  return {
    check(name: string, cond: boolean, extra?: unknown) {
      if (cond) {
        passes++;
        return;
      }
      fails++;
      console.log(`FAIL [${suite}] ${name}`, extra === undefined ? '' : JSON.stringify(extra));
    },
    summary(): CheckSummary {
      console.log(`[${suite}] ${passes} passed, ${fails} failed`);
      return { suite, passes, fails };
    },
  };
}
