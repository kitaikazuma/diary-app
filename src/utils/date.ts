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
