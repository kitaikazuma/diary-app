import { renderCalendar } from "../components/calendar";
import { getEntriesByMonth, importEntries } from "../api/entries";
import { downloadBackup, parseBackup } from "../api/backup";
import { signOut } from "../api/auth";
import { getTodayString, getWeekStart } from "../utils/date";

//関数の外に置くことで画面を切り替えても値が残る
const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth(); // 0始まり

type CalendarViewOptions = {
    onLogout: () => void;
};

export function renderCalendarView(container: HTMLElement, opptions: CalendarViewOptions): void {
    //ボタン用の箱とカレンダー用の箱を作る
    const calendarArea = document.createElement("div");
    const toolsArea = document.createElement("div");
    toolsArea.className = "calendar-tools";
    container.appendChild(calendarArea);
    container.appendChild(toolsArea);

    async function draw() {
        try {
            const entries = await getEntriesByMonth(viewYear, viewMonth);
            //calendar.tsの関数を呼び出す
            renderCalendar(calendarArea, {
                year: viewYear,
                month: viewMonth,
                entries,
                onSelectDate: (date) => {
                    location.hash = `#/entry/${date}`;
                },
                onChangeMonth: (y, m) => {
                    viewYear = y;
                    viewMonth = m;
                    draw();
                },
            });
        } catch (e) {
            calendarArea.textContent =
                "日記の読み込みに失敗しました。通信状況を確認して、ページを更新してください";
        }
    }

    //ボタンの作成と処理
    //エクスポート
    const exportBtn = document.createElement("button");
    exportBtn.textContent = "エクスポート";
    //クリック時にdownloadBackup()を呼ぶ
    exportBtn.addEventListener("click", () => downloadBackup());

    //インポート　ファイル選択欄
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".json,application/json";
    //インポートをbuttonの見た目にする？
    fileInput.hidden = true; //欄そのものは隠す
    const importBtn = document.createElement("button");
    importBtn.textContent = "インポート";
    importBtn.addEventListener("click", () => fileInput.click()); //ボタンを押したらfileInputを開く

    //ウィークリー画面移行ボタン
    const weekBtn = document.createElement("button");
    weekBtn.textContent = "今週のまとめ";
    weekBtn.addEventListener("click", () => {
        location.hash = `#/week/${getWeekStart(getTodayString())}`;
    });
    //ログアウトボタン
    const logoutBtn = document.createElement("button");
    logoutBtn.textContent = "ログアウト";
    logoutBtn.addEventListener("click", async () => {
        await signOut();
        opptions.onLogout(); //ログイン画面を描画する
    });

    fileInput.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        if (!file) return;

        try {
            const entries = parseBackup(await file.text());
            if (
                !confirm(
                    `${entries.length}件の日記を取り込みます。同じ日付は更新日時が新しい方を残します。`,
                )
            ) {
                return;
            }
            const count = await importEntries(entries);
            alert(`${count}件を取り込みました`);
            draw(); //取り込んだ日記をカレンダーに反映する
        } catch (e) {
            alert("取り込みに失敗しました：" + (e as Error).message);
        } finally {
            fileInput.value = ""; //同じファイルをもう一度選べるようにする
        }
    });

    toolsArea.appendChild(exportBtn);
    toolsArea.appendChild(importBtn);
    toolsArea.appendChild(weekBtn);
    toolsArea.appendChild(logoutBtn);

    draw();
}
