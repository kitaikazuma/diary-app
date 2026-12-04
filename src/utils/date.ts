//カレンダーの日付周りの関数を書くファイル

//数字を2桁に揃える
const pad = (n: number): string => String(n).padStart(2, "0");

//YYYY-MM-DDにする。また、端末のローカル時刻で作る
export function toDateString(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

//今日の日付文字列
export function getTodayString(): string {
    return toDateString(new Date());
}

//年・月・日→ YYYY-MM-DD
export function makeDateString(year: number, month: number, day: number): string {
    return `${year}-${pad(month + 1)}-${pad(day)}`;
}

//その月の日数
export function getDaysInMonth(year: number, month: number): number {
    return new Date(year, month + 1, 0).getDate();
}

//その月の1日の曜日(0=日曜日～6=土曜日)
export function getFirstWeekday(year: number, month: number): number {
    return new Date(year, month, 1).getDay();
}

//月を前後に動かす(12月の次は翌年の1月になるように自動で調整される)
export function addMonths(
    year: number,
    month: number,
    diff: number,
): { year: number; month: number } {
    const d = new Date(year, month + diff, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
}

//YYYY-MM-DDの文字列から分割したnumber型変数にする関数
function parseDateString(date: string): Date {
    //年月日を分ける
    const [yStr, mStr, dStr] = date.split("-");
    //string型をnumber型に変える
    const y = Number(yStr);
    const m = Number(mStr);
    const d = Number(dStr);
    return new Date(y, m - 1, d);
}

//週の開始(月曜日)を求める関数
export function getWeekStart(date: string): string {
    //渡された日付を取得
    const target = parseDateString(date);
    //何曜日か取得
    const weekday = target.getDay();
    //月曜から何日目かを求める
    const weekStartDay = (weekday + 6) % 7;
    //月曜日の日付にする
    target.setDate(target.getDate() - weekStartDay);
    return toDateString(target);
}

//日付に指定の日付を足した日付を返す関数
export function addDays(date: string, days: number): string {
    //渡された日付を取得
    const target = parseDateString(date);
    //渡された日付からdays分ずらす
    target.setDate(target.getDate() + days);
    //ずらした日付を返す
    return toDateString(target);
}

//'2026-11-30' → '11月30日'
export function formatMonthDay(date: string): string {
    const [, m, d] = date.split("-");
    return `${Number(m)}月${Number(d)}日`;
}

//例：2026-12-03→2026年12月3日(木)にする
export function formatDateWithWeekday(date: string): string {
    const [y, m, d] = date.split("-").map(Number);
    const day = ["日", "月", "火", "水", "木", "金", "土"][new Date(y, m - 1, d).getDay()];
    return `${y}年${m}月${d}日(${day})`;
}
