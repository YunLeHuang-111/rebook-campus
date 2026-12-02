/**
 * 政大學院、學士班單位與部分系必修課（4 號維護的參考資料）。
 *
 * 學院／學系來源：國立政治大學「114 學年度第 2 學期教學單位清單」附表三 學制班別一覽表（學士班），
 *   https://www.nccu.edu.tw/var/file/0/1000/img/7/748643962.pdf ，2026-12-02 擷取。
 *   地政、歐語、東南亞語的「學籍分組」不另列；名稱照原文。
 * 必修課來源：各系公開課程地圖／課程手冊（見 REQUIRED_COURSES 每筆 source），版本年份不一，
 *   **不是**本學期正式必修科目表；正式以教務處「必修科目表查詢」為準。
 *
 * 不收錄教師姓名：示範商品是虛構的，不能把真實老師和虛構用書綁在一起（團隊規則：不捏造教師背書）。
 * 老師由賣家刊登時自填，畫面標示 Seller-reported。
 */

export interface College { id: string; name: string }
export interface Department { id: string; name: string; collegeId: string; /** Figma 首頁磚上的英文縮寫（有才填） */ short?: string }

export const COLLEGES: College[] = [
  { id: 'la', name: '文學院' },
  { id: 'ss', name: '社會科學學院' },
  { id: 'commerce', name: '商學院' },
  { id: 'comm', name: '傳播學院' },
  { id: 'fl', name: '外國語文學院' },
  { id: 'law', name: '法學院' },
  { id: 'science', name: '理學院' },
  { id: 'ia', name: '國際事務學院' },
  { id: 'edu', name: '教育學院' },
  { id: 'ici', name: '創新國際學院' },
  { id: 'info', name: '資訊學院' },
  { id: 'x', name: 'X 實驗學院' },
];

export const DEPARTMENTS: Department[] = [
  { id: 'chinese', name: '中國文學系', collegeId: 'la' },
  { id: 'history', name: '歷史學系', collegeId: 'la' },
  { id: 'philosophy', name: '哲學系', collegeId: 'la' },

  { id: 'ps', name: '政治學系', collegeId: 'ss' },
  { id: 'sociology', name: '社會學系', collegeId: 'ss' },
  { id: 'pf', name: '財政學系', collegeId: 'ss' },
  { id: 'pa', name: '公共行政學系', collegeId: 'ss' },
  { id: 'land', name: '地政學系', collegeId: 'ss' },
  { id: 'econ', name: '經濟學系', collegeId: 'ss', short: 'ECON' },
  { id: 'ethnology', name: '民族學系', collegeId: 'ss' },

  { id: 'ib', name: '國際經營與貿易學系', collegeId: 'commerce' },
  { id: 'money', name: '金融學系', collegeId: 'commerce' },
  { id: 'acct', name: '會計學系', collegeId: 'commerce', short: 'ACCT' },
  { id: 'stat', name: '統計學系', collegeId: 'commerce', short: 'STAT' },
  { id: 'ba', name: '企業管理學系', collegeId: 'commerce' },
  { id: 'mis', name: '資訊管理學系', collegeId: 'commerce', short: 'MIS' },
  { id: 'fin', name: '財務管理學系', collegeId: 'commerce' },
  { id: 'rmi', name: '風險管理與保險學系', collegeId: 'commerce' },

  { id: 'journalism', name: '新聞學系', collegeId: 'comm' },
  { id: 'advertising', name: '廣告學系', collegeId: 'comm' },
  { id: 'rtv', name: '廣播電視學系', collegeId: 'comm' },
  { id: 'comm-bachelor', name: '傳播學院傳播學士學位學程', collegeId: 'comm' },
  { id: 'comm-undeclared', name: '傳播學院大一大二不分系', collegeId: 'comm' },

  { id: 'english', name: '英國語文學系', collegeId: 'fl' },
  { id: 'arabic', name: '阿拉伯語文學系', collegeId: 'fl' },
  { id: 'slavic', name: '斯拉夫語文學系', collegeId: 'fl' },
  { id: 'japanese', name: '日本語文學系', collegeId: 'fl' },
  { id: 'korean', name: '韓國語文學系', collegeId: 'fl' },
  { id: 'turkish', name: '土耳其語文學系', collegeId: 'fl' },
  { id: 'european', name: '歐洲語文學系', collegeId: 'fl' },
  { id: 'sea', name: '東南亞語文學系', collegeId: 'fl' },
  { id: 'sea-program', name: '東南亞語言與文化學士學位學程', collegeId: 'fl' },

  { id: 'law', name: '法律學系', collegeId: 'law' },

  { id: 'math', name: '應用數學系', collegeId: 'science' },
  { id: 'psy', name: '心理學系', collegeId: 'science', short: 'PSY' },
  { id: 'ep', name: '電子物理學士學位學程', collegeId: 'science' },

  { id: 'diplomacy', name: '外交學系', collegeId: 'ia' },

  { id: 'education', name: '教育學系', collegeId: 'edu' },

  { id: 'ici', name: '創新國際學院學士班', collegeId: 'ici' },

  { id: 'cs', name: '資訊科學系', collegeId: 'info' },
  { id: 'dct', name: '數位內容與科技學士學位學程', collegeId: 'info' },
  { id: 'ai', name: '人工智慧應用學士學位學程', collegeId: 'info' },

  { id: 'sport', name: '運動產業與文化學士學位學程', collegeId: 'x' },
];

export interface RequiredCourseList {
  departmentId: string;
  courses: string[];
  /** 公開來源與版本；不是本學期正式科目表 */
  source: { label: string; url: string };
  /** 只找到部分必修時為 true */
  partial?: boolean;
}

/** 已查到公開來源的系；其他系顯示「必修清單尚未建立」。課名去掉（上下）、（一）（二）等以利比對。 */
export const REQUIRED_COURSES: RequiredCourseList[] = [
  {
    departmentId: 'econ',
    courses: ['經濟學', '微積分', '個體經濟學', '統計學', '總體經濟學'],
    source: { label: '經濟學系課程學習地圖', url: 'https://newdoc.nccu.edu.tw/coursemap/208_1_62fff317-a87e-40bf-ada1-d48cc0ddccbb.pdf' },
  },
  {
    departmentId: 'mis',
    courses: ['微積分', '經濟學', '初級會計學', '計算機概論', '程式設計', '統計學', '商事法', '資料結構', '資訊管理', '系統分析與設計', '資料庫管理', '管理科學', '管理學', '社會責任與倫理', '資訊系統專案設計', '企業資料通訊'],
    source: { label: '資訊管理學系 108 學年度課程手冊', url: 'https://mis2.nccu.edu.tw/uploads/asset/data/5d3e5cf41d41c8026c02d882/108%E5%AD%B8%E5%B9%B4%E5%BA%A6%E8%AA%B2%E7%A8%8B%E6%89%8B%E5%86%8A_%E8%B3%87%E7%AE%A1%E7%B3%BB0724.pdf' },
  },
  {
    departmentId: 'acct',
    courses: ['中級會計學', '成本管理會計'],
    source: { label: '會計學系 108 學年度課程手冊', url: 'https://acct.nccu.edu.tw/uploads/asset/data/5d3968011d41c8126e039707/108_%E6%9C%83%E8%A8%88%E5%AD%B8%E7%B3%BB%E8%AA%B2%E7%A8%8B%E6%89%8B%E5%86%8A%E5%90%88%E4%BD%B5%E6%AA%9420190725.pdf' },
    partial: true,
  },
  {
    departmentId: 'stat',
    courses: ['統計學', '微積分', '線性代數', '經濟學', '初級會計學', '商事法', '程式設計與統計軟體', '數理統計學'],
    source: { label: '統計學系課程手冊（108 年第四版）', url: 'https://stat.nccu.edu.tw/uploads/asset/data/5d2ef93b1d41c8155d00192d/%E8%AA%B2%E7%A8%8B%E6%89%8B%E5%86%8A_108__%E5%90%AB%E6%9B%B8%E7%B1%A4_.pdf' },
  },
  {
    departmentId: 'psy',
    courses: ['普通心理學', '心理及教育統計學', '心理實驗法', '心理測驗', '生理心理學', '性格心理學', '發展心理學', '知覺心理學', '人類學習與認知'],
    source: { label: '心理學系學士班專業必修科目表（115 學年起）', url: 'https://psy.nccu.edu.tw/PageDoc/Detail?fid=2877&id=789' },
  },
];

export function getDepartment(id: string | undefined | null): Department | undefined {
  if (!id) return undefined;
  const k = id.trim().toLowerCase();
  return DEPARTMENTS.find((d) => d.id === k);
}

export function getCollege(id: string | undefined | null): College | undefined {
  return id ? COLLEGES.find((c) => c.id === id) : undefined;
}

export function departmentsOf(collegeId: string): Department[] {
  return DEPARTMENTS.filter((d) => d.collegeId === collegeId);
}

export function requiredCoursesOf(departmentId: string): RequiredCourseList | undefined {
  return REQUIRED_COURSES.find((r) => r.departmentId === departmentId);
}

/** 課名正規化：去空白、去（一）（二）（上下）等學期序號，用於把賣家填的課名對到必修清單。 */
export function normalizeCourseName(name: string): string {
  return name.trim().replace(/\s+/g, '').replace(/[（(][一二三四上下\d、,，]+[)）]/g, '').toLowerCase();
}

export function isRequiredCourse(departmentId: string | undefined, courseName: string): boolean {
  if (!departmentId) return false;
  const list = requiredCoursesOf(departmentId);
  const n = normalizeCourseName(courseName);
  return Boolean(list && n && list.courses.some((c) => normalizeCourseName(c) === n));
}
