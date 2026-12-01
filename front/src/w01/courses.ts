import type { Course } from "./timetable.ts";
// POSSE大学の授業データ（docker/postgres/init/01-courses.sql と同じ中身）
// teacher が null の授業は、担当の先生がまだ決まっていない


export const courses: Course[] = [
  { id: 1, code: "CS101", name: "プログラミング入門", teacher: "前田 光", day: 1, period: 1, room: "J201", credits: 2, required: true },
  { id: 2, code: "EC100", name: "経済学入門", teacher: "藤田 剛", day: 1, period: 1, room: "A101", credits: 2, required: true },
  { id: 3, code: "IE110", name: "情報倫理", teacher: "岡田 恵", day: 1, period: 3, room: "J101", credits: 2, required: true },
  { id: 4, code: "EN101", name: "英語コミュニケーションⅠ", teacher: "石川 舞", day: 1, period: 2, room: "B203", credits: 1, required: true },
  { id: 5, code: "MA110", name: "微分積分", teacher: "小川 拓", day: 1, period: 4, room: "C305", credits: 2, required: false },
  { id: 6, code: "SO120", name: "社会学概論", teacher: "中島 葉月", day: 1, period: 5, room: "A202", credits: 2, required: false },
  { id: 7, code: "DB210", name: "データベース論", teacher: "西村 亮", day: 2, period: 1, room: "J201", credits: 2, required: true },
  { id: 8, code: "EN102", name: "英語コミュニケーションⅡ", teacher: "石川 舞", day: 2, period: 2, room: "B203", credits: 1, required: true },
  { id: 9, code: "PG220", name: "Webプログラミング演習", teacher: "前田 光", day: 2, period: 3, room: "J201", credits: 2, required: false },
  { id: 10, code: "LA150", name: "線形代数", teacher: "小川 拓", day: 2, period: 4, room: "C305", credits: 2, required: false },
  { id: 11, code: "HI130", name: "日本史概説", teacher: null, day: 2, period: 5, room: "A101", credits: 2, required: false },
  { id: 12, code: "ST201", name: "統計学", teacher: "大野 誠", day: 3, period: 2, room: "J101", credits: 2, required: true },
  { id: 13, code: "NW220", name: "ネットワーク論", teacher: "西村 亮", day: 3, period: 4, room: "J201", credits: 2, required: false },
  { id: 14, code: "PS100", name: "心理学概論", teacher: "長谷川 茜", day: 3, period: 1, room: "D110", credits: 2, required: false },
  { id: 15, code: "DS230", name: "データ分析演習", teacher: "大野 誠", day: 3, period: 3, room: "J201", credits: 2, required: false },
  { id: 16, code: "PE100", name: "体育実技", teacher: "村上 翔", day: 3, period: 5, room: "体育館", credits: 1, required: false },
  { id: 17, code: "PG120", name: "プログラミング演習", teacher: "前田 光", day: 4, period: 3, room: "J201", credits: 2, required: true },
  { id: 18, code: "PS200", name: "認知心理学", teacher: "長谷川 茜", day: 4, period: 4, room: "D110", credits: 2, required: false },
  { id: 19, code: "MK210", name: "マーケティング論", teacher: "藤田 剛", day: 4, period: 2, room: "A202", credits: 2, required: false },
  { id: 20, code: "LI140", name: "文学講読", teacher: null, day: 4, period: 1, room: "B101", credits: 2, required: false },
  { id: 21, code: "CN100", name: "中国語Ⅰ", teacher: "王 静", day: 4, period: 5, room: "B203", credits: 1, required: false },
  { id: 22, code: "AL230", name: "アルゴリズム", teacher: "前田 光", day: 5, period: 1, room: "J101", credits: 2, required: true },
  { id: 23, code: "SE240", name: "ソフトウェア工学", teacher: "西村 亮", day: 5, period: 2, room: "J101", credits: 2, required: false },
  { id: 24, code: "UX250", name: "UXデザイン演習", teacher: "岡田 恵", day: 5, period: 3, room: "J202", credits: 2, required: false },
  { id: 25, code: "CA200", name: "キャリアデザイン", teacher: "中島 葉月", day: 5, period: 4, room: "A101", credits: 1, required: false },
  { id: 26, code: "SE300", name: "ゼミ", teacher: "大野 誠", day: 5, period: 5, room: "J301", credits: 2, required: true },
  { id: 27, code: "AI260", name: "人工知能概論", teacher: "小川 拓", day: 2, period: 1, room: "J101", credits: 2, required: false },
  { id: 28, code: "LW110", name: "法学入門", teacher: "森下 隆", day: 1, period: 2, room: "A101", credits: 2, required: false },
  { id: 29, code: "BZ120", name: "簿記演習", teacher: "藤田 剛", day: 3, period: 4, room: "A202", credits: 2, required: false },
  { id: 30, code: "ART100", name: "美術史", teacher: "中島 葉月", day: 4, period: 1, room: "B101", credits: 2, required: false },
];
