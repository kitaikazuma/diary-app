//過去のまとめの一覧画面
import { getSummaries } from "../api/summaries";
import type { WeeklySummary } from "../types/diary";
import { addDays, formatMonthDay } from "../utils/date";
import "../styles/summaryList.css";

//1回に読み込む件数(約1年分)
const PAGE_SIZE = 52;

export async function renderSummaryListView(container: HTMLElement): Promise<void> {
    //前の画面を消す
    container.innerHTML = "";

    //---ヘッダー---//
    //カレンダーに戻るボタン
    const backBtn = document.createElement("button");
    backBtn.className = "list__back-btn";
    backBtn.textContent = "＜カレンダー";
    //カレンダーに戻るイベント登録
    backBtn.addEventListener("click", () => {
        location.hash = "#/";
    });
    //タイトル
    const title = document.createElement("div");
    title.className = "list__title";
    title.textContent = "まとめ一覧";
    const nav = document.createElement("div");
    //ヘッダーをまとめる
    nav.className = "list__nav";
    nav.appendChild(backBtn);
    nav.appendChild(title);

    //---メッセージ欄(0件のときの案内・エラー)---//
    const message = document.createElement("div");
    message.hidden = true;

    //エラーメッセージ表示関数
    function showMessage(text: string, isError: boolean): void {
        message.textContent = text;
        message.className = isError ? "list__message list__message--error" : "list__message";
        message.hidden = false;
    }

    //---メイン(カードを並べる箱)---//
    const main = document.createElement("div");
    main.className = "list__main";

    //---もっと見るボタン---//
    const moreBtn = document.createElement("button");
    moreBtn.className = "list__more";
    moreBtn.textContent = "もっと見る";
    moreBtn.hidden = true;
    //コンテナにまとめる
    container.appendChild(nav);
    container.appendChild(message);
    container.appendChild(main);
    container.appendChild(moreBtn);

    //---読み込み---//
    let loaded = 0; //読み込み済みの件数
    let currentMonth = ""; //直前に出した月の見出し(「もっと見る」をまたいでも覚えておく)

    //さらに読み込む
    async function loadMore(): Promise<void> {
        moreBtn.disabled = true;
        message.hidden = true;
        try {
            const summaries = await getSummaries(PAGE_SIZE, loaded);

            for (const s of summaries) {
                //月が変わったら、見出しを作る
                const month = s.weekStart.slice(0, 7); //"2026-12"
                if (month !== currentMonth) {
                    main.appendChild(createMonthTitle(month));
                    currentMonth = month;
                }
                main.appendChild(createCard(s));
            }

            loaded += summaries.length;
            //取得できた件数が、1回分に満たなければ、続きはない
            moreBtn.hidden = summaries.length < PAGE_SIZE;

            if (loaded === 0) {
                showMessage("まとめは、まだありません。「今週のまとめ」から作れます", false);
            }
        } catch {
            showMessage(
                "まとめの読み込みに失敗しました。通信状況を確認して、もう一度試してください",
                true,
            );
            moreBtn.hidden = false; //同じボタンで、再試行できるようにする
        } finally {
            moreBtn.disabled = false;
        }
    }

    moreBtn.addEventListener("click", loadMore);
    await loadMore();
}

//月の見出し:"2026-12" → "2026年12月"
function createMonthTitle(month: string): HTMLElement {
    const [y, m] = month.split("-");
    const el = document.createElement("div");
    el.className = "list__month-title";
    el.textContent = `${y}年${Number(m)}月`;
    return el;
}

//1週間分のカード(押すと、その週のまとめ画面へ移る)
function createCard(s: WeeklySummary): HTMLElement {
    const card = document.createElement("a");
    card.className = "list__card";
    card.href = `#/week/${s.weekStart}`;

    const range = document.createElement("span");
    range.className = "list__card-range";
    range.textContent = `${formatMonthDay(s.weekStart)} 〜 ${formatMonthDay(addDays(s.weekStart, 6))}`;

    const count = document.createElement("span");
    count.className = "list__card-count";
    count.textContent = `日記${s.entryCount}件`;

    const preview = document.createElement("div");
    preview.className = "list__card-preview";
    preview.textContent = makePreview(s);

    card.appendChild(range);
    card.appendChild(count);
    card.appendChild(preview);
    return card;
}

//プレビュー用に、まとめの冒頭を1行だけ取り出す
function makePreview(s: WeeklySummary): string {
    //内容のある、最初の項目を使う
    const source = [s.did, s.growth, s.regret, s.stuck, s.worry, s.advice].find(
        (text) => text.trim() !== "",
    );
    if (!source) return "（内容なし）";

    //最初の1行を取り出し(結果を変数に入れる)、先頭の「・」を外す
    const firstLine = source
        .trim()
        .split("\n")[0]
        .replace(/^・\s*/, "");
    return firstLine.length > 60 ? firstLine.slice(0, 60) + "…" : firstLine;
}
