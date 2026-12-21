//カレンダー作成ファイル

import type { Entry } from "../types/diary";
import * as holiday_jp from "@holiday-jp/holiday_jp";
import {
    addMonths,
    getDaysInMonth,
    getFirstWeekday,
    getTodayString,
    makeDateString,
} from "../utils/date";

type CalendarOptions = {
    year: number;
    month: number;
    entries: Entry[];
    selectedDate: string; //選択中の日付
    onSelectDate: (date: string) => boolean; //日付をクリックした時に呼ぶ
    onChangeMonth: (year: number, month: number) => void; //前月・次月ボタンを押したとき
};

export function renderCalendar(container: HTMLElement, options: CalendarOptions): void {
    //今日の日付を取得
    const today = getTodayString();
    //前の表示を消す
    container.innerHTML = "";
    //要素を作成
    const calendar = document.createElement("div");
    //クラスをつける
    calendar.className = "calendar";

    //曜日を作成
    const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
    //曜日分のセルを作成
    for (const name of weekdays) {
        //セルを作成
        const cell = document.createElement("div");
        //セルにクラスを設定
        cell.className = "calendar__weekday";
        //セルのテキストに曜日を挿入
        cell.textContent = name;
        //calendarの要素の子要素にcell要素をする
        calendar.appendChild(cell);
    }

    //---その月の日数分のセルを作成---//
    //月の最初の曜日を取得
    const firstWeekDay = getFirstWeekday(options.year, options.month);
    //月の日数を取得
    const daysInMonth = getDaysInMonth(options.year, options.month);

    //月初めの空白を作成
    for (let i = 0; i < firstWeekDay; i++) {
        //空のセルを作成
        const emptyCell = document.createElement("div");
        emptyCell.className = "calendar__empty";
        //calendarの子要素にする
        calendar.appendChild(emptyCell);
    }

    //日記のある日付の一覧を作成
    const entryDates = new Set(options.entries.map((e) => e.date));
    //月の日数分のセルを作成
    for (let day = 1; day <= daysInMonth; day++) {
        //YYYY-MM-DDに並び替えて保持
        const dateStr = makeDateString(options.year, options.month, day);
        const dayCell = document.createElement("div");
        dayCell.className = "calendar__day";
        //日付の数字をセルのテキストに挿入
        dayCell.textContent = String(day);
        //年・月・日→ YYYY-MM-DDに並べ替える
        dayCell.dataset.date = dateStr;
        //今日の日付なら、セルに色を付ける
        if (dateStr === today) {
            dayCell.classList.add("calendar__day--today");
        }
        //選択中の日付なら、丸を付ける
        if (dateStr === options.selectedDate) {
            dayCell.classList.add("calendar__day--selected");
        }

        //祝日判定する
        const date = new Date(options.year, options.month, day);
        if (holiday_jp.isHoliday(date)) {
            //trueならクラスを追加
            dayCell.classList.add("calendar__day--holiday");
            //マウスを乗せたときに祝日の名前を出す
            dayCell.title = holiday_jp.between(date, date)[0]?.name ?? "";
        }

        //日記がある日を判定する
        if (entryDates.has(dateStr)) {
            dayCell.classList.add("calendar__day--has-entry");
        }
        calendar.appendChild(dayCell);
    }
    //-------------------------------

    //---ヘッダー部分を作成---//
    //ヘッダー用のdiv作成
    const calendarHeader = document.createElement("div");
    calendarHeader.className = "calendar__header";
    //前月ボタン作成
    const beforeMonthBtn = document.createElement("button");
    beforeMonthBtn.textContent = "＜";
    beforeMonthBtn.className = "header-next-btn";

    //タイトル
    const title = document.createElement("span");
    title.className = "header-title";
    //タイトルに文字を挿入
    title.textContent = `${options.year}年${options.month + 1}月`;

    //今日に戻るボタン
    const todayBtn = document.createElement("button");
    todayBtn.className = "calendar__today-btn";
    todayBtn.textContent = "今日に戻る";
    //次月ボタン
    const afterMonthBtn = document.createElement("button");
    afterMonthBtn.textContent = "＞";
    afterMonthBtn.className = "header-next-btn";

    //Headerに順番に入れる
    calendarHeader.appendChild(beforeMonthBtn);
    calendarHeader.appendChild(title);
    calendarHeader.appendChild(todayBtn);
    calendarHeader.appendChild(afterMonthBtn);

    //前月ボタンを押したときの処理
    beforeMonthBtn.addEventListener("click", () => {
        const next = addMonths(options.year, options.month, -1);
        options.onChangeMonth(next.year, next.month);
    });
    //次月ボタンを押したときの処理
    afterMonthBtn.addEventListener("click", () => {
        const next = addMonths(options.year, options.month, 1);
        options.onChangeMonth(next.year, next.month);
    });
    //----------------------------

    function changeSelect(target: HTMLElement) {
        //.calendar__day--selectedが付いているクラスを探す
        const lastCell = document.querySelector(".calendar__day--selected");
        //クラスを外す
        lastCell?.classList.remove("calendar__day--selected");
        //付け替える
        target.classList.add("calendar__day--selected");
    }

    //---カレンダーのマスを押したときの処理---
    calendar.addEventListener("click", (e) => {
        //押された場所から一番近い日付マスを探す
        const target = (e.target as HTMLElement).closest<HTMLElement>(".calendar__day");
        //日付マス以外は無視
        if (!target) {
            return;
        }
        //日付データ
        const date = target.dataset.date;
        if (!date) return;
        //falseが返ってきたら(破棄を断った場合)、選択は動かさない
        if (options.onSelectDate(date) === false) return;
        //選んだセルに、丸を付け替える
        changeSelect(target);
    });

    //今日に戻るボタンの処理
    todayBtn.addEventListener("click", () => {
        const now = new Date();
        options.onChangeMonth(now.getFullYear(), now.getMonth());
    });

    //ヘッダーをcontainerに追加する
    container.appendChild(calendarHeader);
    //containerの要素の子要素にcalendarをする
    container.appendChild(calendar);
}
