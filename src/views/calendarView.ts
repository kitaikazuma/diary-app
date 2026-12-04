import { renderCalendar } from "../components/calendar";
import { getEntriesByMonth, importEntries } from "../api/entries";
import { downloadBackup, parseBackup } from "../api/backup";
import { signOut } from "../api/auth";
import { getTodayString, getWeekStart } from "../utils/date";
import { renderSearchResults } from "../components/searchResults";

//関数の外に置くことで画面を切り替えても値が残る
const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth(); // 0始まり
//
let searchQuery: string = "";
//パネルを開いているか
let searchOpen: boolean = false;

type CalendarViewOptions = {
    onLogout: () => void;
};

export function renderCalendarView(container: HTMLElement, opptions: CalendarViewOptions): void {
    //検索欄追加
    const searchForm = document.createElement("form");
    searchForm.className = "calendar-search";
    //検索欄
    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "calendar-search__input";
    searchInput.placeholder = "日記を検索";
    searchInput.value = searchQuery;
    //検索ボタン
    const searchBtn = document.createElement("button");
    searchBtn.type = "submit";
    searchBtn.textContent = "検索";
    //クリアボタン
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.textContent = "×";
    clearBtn.setAttribute("aria-label", "検索を止める");

    searchForm.appendChild(searchInput);
    searchForm.appendChild(searchBtn);
    searchForm.appendChild(clearBtn);

    //ボタン用の箱とカレンダー用の箱を作る
    const calendarArea = document.createElement("div");
    const toolsArea = document.createElement("div");
    toolsArea.className = "calendar-tools";

    //検索パネル用の箱
    //検索欄とパネルを入れる箱
    const searchWrap = document.createElement("div");
    searchWrap.className = "calendar-search-wrap";
    //結果を表示するパネル
    const resultsArea = document.createElement("div");
    resultsArea.className = "calendar-search-results";
    //背景を押したときに処理をする用のパネル
    const backdrop = document.createElement("div");
    backdrop.className = "calendar-search-backdrop";
    searchWrap.appendChild(searchForm);
    searchWrap.appendChild(resultsArea);

    container.appendChild(backdrop);
    container.appendChild(searchWrap);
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

    //サマリーリスト遷移ボタン
    const summaryListBtn = document.createElement("button");
    summaryListBtn.textContent = "一覧";
    //ボタンのイベント登録
    summaryListBtn.addEventListener("click", () => {
        location.hash = "#/summaries";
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

    //パネルに表示している検索キーワード(同じキーワードなら、読み込み直さない)
    let renderedQuery = "";

    //パネルを開く
    function openSearch(): void {
        if (searchQuery === "") return;
        searchOpen = true;
        resultsArea.hidden = false;
        backdrop.hidden = false;
        if (renderedQuery !== searchQuery) {
            renderedQuery = searchQuery;
            renderSearchResults(resultsArea, searchQuery);
        }
    }

    //パネルを閉じる
    function closeSearch(): void {
        searchOpen = false;
        resultsArea.hidden = true;
        backdrop.hidden = true;
    }

    //検索ボタン
    searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        searchQuery = searchInput.value.trim();
        clearBtn.hidden = searchQuery === "";
        renderedQuery = "";
        if (searchQuery === "") {
            closeSearch();
        } else {
            openSearch();
        }
    });

    //キーワードを消して閉じる
    clearBtn.addEventListener("click", () => {
        searchQuery = "";
        searchInput.value = "";
        renderedQuery = "";
        clearBtn.hidden = true;
        closeSearch();
        searchInput.focus();
    });

    //パネルの外を押したら、閉じる
    backdrop.addEventListener("click", closeSearch);

    //Escキーで閉じる
    searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeSearch();
    });

    //検索欄を押したとき、キーワードが残っていれば、パネルをもう一度開く
    searchInput.addEventListener("focus", () => {
        if (searchQuery !== "" && searchInput.value.trim() === searchQuery) openSearch();
    });

    //最初の表示
    clearBtn.hidden = searchQuery === "";
    if (searchOpen && searchQuery !== "") {
        openSearch();
    } else {
        closeSearch();
    }

    toolsArea.appendChild(exportBtn);
    toolsArea.appendChild(importBtn);
    toolsArea.appendChild(weekBtn);
    toolsArea.appendChild(summaryListBtn);
    toolsArea.appendChild(logoutBtn);

    draw();
    //表示後検索キーワードを初期化する
    renderedQuery = "";
    //表示後まだフラグが立ってたら検索結果パネルを開く
    if (searchOpen) openSearch();
}
