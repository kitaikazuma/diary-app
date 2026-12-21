import { renderCalendar } from "../components/calendar";
import { getEntriesByMonth, importEntries } from "../api/entries";
import { downloadBackup, parseBackup } from "../api/backup";
import { signOut } from "../api/auth";
import { getTodayString, getWeekStart } from "../utils/date";
import { renderSearchResults } from "../components/searchResults";
import { renderEntryView, type EntryViewHandle } from "./entryView";
import { clearAllDrafts } from "../api/draft";

//関数の外に置くことで画面を切り替えても値が残る
const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth(); // 0始まり
//今選んでる日付
let selectedDate = getTodayString();
//
let searchQuery: string = "";
//パネルを開いているか
let searchOpen: boolean = false;

type CalendarViewOptions = {
    onLogout: () => void;
};

export function renderCalendarView(container: HTMLElement, options: CalendarViewOptions): void {
    //日記があるかの判定
    let currentEntry: EntryViewHandle | null = null;
    //検索欄追加
    const searchForm = document.createElement("form");
    searchForm.className = "calendar__search";
    //検索欄
    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "calendar__search__input";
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
    calendarArea.className = "calendar__area";
    const toolsArea = document.createElement("div");
    toolsArea.className = "calendar__tools";
    //メニューの箱
    const menuWrap = document.createElement("div");
    menuWrap.className = "calendar__menu-wrap";

    //メニューボタン
    const menuBtn = document.createElement("button");
    menuBtn.className = "calendar__menu-btn";
    menuBtn.textContent = "⋯";

    //メニューパネル
    const menuPanel = document.createElement("div");
    menuPanel.className = "calendar__menu-panel";
    menuPanel.hidden = true;

    menuWrap.appendChild(menuBtn);
    menuWrap.appendChild(menuPanel);

    //検索パネル用の箱
    //検索欄とパネルを入れる箱
    const searchWrap = document.createElement("div");
    searchWrap.className = "calendar__search-wrap";
    //結果を表示するパネル
    const resultsArea = document.createElement("div");
    resultsArea.className = "calendar__search-results";
    //背景を押したときに処理をする用のパネル
    const backdrop = document.createElement("div");
    backdrop.className = "calendar__search-backdrop";
    searchWrap.appendChild(searchForm);
    searchWrap.appendChild(resultsArea);

    //-----entryView-----//
    //日記用の箱
    const entryArea = document.createElement("div");
    entryArea.className = "calendar__entry-area";

    //-------------------//

    //左右分割にする用の箱
    const layoutContainer = document.createElement("div");
    layoutContainer.className = "calendar__layout-container";

    layoutContainer.appendChild(backdrop);
    layoutContainer.appendChild(searchWrap);
    layoutContainer.appendChild(calendarArea);
    layoutContainer.appendChild(toolsArea);
    layoutContainer.appendChild(entryArea);
    container.appendChild(layoutContainer);

    async function draw() {
        try {
            const entries = await getEntriesByMonth(viewYear, viewMonth);
            //calendar.tsの関数を呼び出す
            renderCalendar(calendarArea, {
                year: viewYear,
                month: viewMonth,
                entries,
                selectedDate,
                onSelectDate: (date) => {
                    if (isWide()) {
                        //変更があり、破棄しないなら、何もしない
                        if (!confirmDiscard()) {
                            return false;
                        }
                        //記述欄を更新する
                        renderEntryArea(date);
                    } else {
                        selectedDate = date;
                        //スマホ版なら記述画面に遷移
                        location.hash = `#/entry/${date}`;
                    }
                    return true;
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
    exportBtn.addEventListener("click", () => {
        downloadBackup();
        closeMenu();
    });

    //インポート　ファイル選択欄
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".json,application/json";
    //インポートをbuttonの見た目にする？
    fileInput.hidden = true; //欄そのものは隠す
    const importBtn = document.createElement("button");
    importBtn.textContent = "インポート";
    importBtn.addEventListener("click", () => {
        fileInput.click();
        closeMenu();
    }); //ボタンを押したらfileInputを開く

    //ウィークリー画面移行ボタン
    const weekBtn = document.createElement("button");
    weekBtn.className = "btn-primary";
    weekBtn.textContent = "この週のまとめ";
    weekBtn.addEventListener("click", () => {
        location.hash = `#/week/${getWeekStart(selectedDate)}`;
    });

    //サマリーリスト遷移ボタン
    const summaryListBtn = document.createElement("button");
    summaryListBtn.className = "btn-primary";
    summaryListBtn.textContent = "一覧";
    //ボタンのイベント登録
    summaryListBtn.addEventListener("click", () => {
        location.hash = "#/summaries";
    });

    //ログアウトボタン
    const logoutBtn = document.createElement("button");
    logoutBtn.className = "btn-danger";
    logoutBtn.textContent = "ログアウト";
    logoutBtn.addEventListener("click", async () => {
        closeMenu();
        if (!confirm("ログアウトしますか？")) return;
        await signOut();
        clearAllDrafts();
        options.onLogout(); //ログイン画面を描画する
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
            renderSearchResults(resultsArea, searchQuery, {
                onSelect: (date) => {
                    //PC版の場合
                    if (isWide()) {
                        //未保存の確認 okの場合
                        if (confirmDiscard()) {
                            //検索パネルを閉じる
                            closeSearch();
                            //検索パネルを閉じた後に記述欄を描写
                            renderEntryArea(date);
                            //検索の日付が別の月の場合の処理
                            const [y, m] = date.split("-").map(Number);
                            viewYear = y;
                            viewMonth = m - 1;
                            draw();
                        }
                    } else {
                        location.hash = `#/entry/${date}`;
                    }
                },
            });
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

    //メニューを開く・閉じる
    function openMenu(): void {
        menuPanel.hidden = false;
        menuBtn.setAttribute("aria-expanded", "true");
    }
    function closeMenu(): void {
        menuPanel.hidden = true;
        menuBtn.setAttribute("aria-expanded", "false");
    }

    menuBtn.addEventListener("click", () => {
        //閉じていれば開く、空いていれば閉じる
        menuPanel.hidden ? openMenu() : closeMenu();
    });
    menuWrap.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeMenu();
    });

    //PCか判定する関数
    function isWide() {
        //ブラウザAPIで現在その条件に一致しているか取得するもの
        const mediaQuery = window.matchMedia("(min-width: 768px)");
        //true/falseで返す
        return mediaQuery.matches;
    }

    //押した順番を数える変数
    let entryToken = 0;

    //entryViewを初期化して再表示する関数
    async function renderEntryArea(date: string): Promise<void> {
        //選択中の日付を覚える
        selectedDate = date;
        //この呼び出しの番号
        const token = ++entryToken;
        let handle: EntryViewHandle;
        //仮の箱に日記をまずは書く
        const box = document.createElement("div");
        try {
            handle = await renderEntryView(box, date, {
                onSaved: () => {
                    draw();
                },
                onDeleted: () => {
                    draw();
                    renderEntryArea(getTodayString());
                },
            });
        } catch {
            //読み込みに失敗した場合
            if (token !== entryToken) return;
            currentEntry = null;
            entryArea.textContent = "日記の読み込みに失敗しました。もう一度日付を押してください";
            return;
        }
        //待っている間に、別の日が押されていたら書かずに終わる
        if (token !== entryToken) return;
        //
        currentEntry = handle;
        //完成した箱で中身を書き換える
        entryArea.replaceChildren(box);
    }

    //日付を押したときの確認の処理関数
    function confirmDiscard(): boolean {
        //日記が無いならtrue
        if (!currentEntry?.isDirty()) return true;
        //noを押したらfalse
        if (!confirm("保存していない変更があります。破棄して移動しますか？")) return false;
        //保存予約などを消す処理
        currentEntry.discardDraft(); // ← 足す
        return true;
    }

    //メニュー
    menuPanel.appendChild(exportBtn);
    menuPanel.appendChild(importBtn);
    menuPanel.appendChild(fileInput);
    menuPanel.appendChild(logoutBtn);

    toolsArea.appendChild(weekBtn);
    toolsArea.appendChild(summaryListBtn);
    toolsArea.appendChild(menuWrap);

    draw();
    //pcの場合日記を開く
    if (isWide()) {
        renderEntryArea(getTodayString());
    }
    //表示後検索キーワードを初期化する
    renderedQuery = "";
    //表示後まだフラグが立ってたら検索結果パネルを開く
    if (searchOpen) openSearch();
}
