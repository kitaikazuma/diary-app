//検索機能
//検索結果の一覧を描く部品
import { searchEntries } from "../api/entries";
import type { Entry } from "../types/diary";
import { formatDateWithWeekday } from "../utils/date";
import { makeSnippet, splitTerms } from "../utils/text";
import "../styles/search.css";

//1回に読み込む数
const PAGE_SIZE = 30;

//
type option = {
    onSelect?: (date: string) => void;
};

//サーチ結果を描画する関数
export async function renderSearchResults(
    container: HTMLElement,
    query: string,
    options?: option,
): Promise<void> {
    //前の表示を消す
    container.innerHTML = "";

    //メッセージ欄
    const message = document.createElement("div");
    message.hidden = true;

    //メッセージ表示関数
    function showMessage(text: string, isError: boolean): void {
        message.textContent = text;
        message.className = isError ? "search__message search__message--error" : "search__message";
        message.hidden = false;
    }

    //結果のカードを並べる箱
    const list = document.createElement("div");

    //もっと見るボタン
    const moreBtn = document.createElement("button");
    moreBtn.textContent = "もっと見る";
    moreBtn.hidden = true;

    //画面に置く
    container.appendChild(message);
    container.appendChild(list);
    container.appendChild(moreBtn);

    //-----読み込み-----//
    //読み込み済み件数
    let loaded = 0;

    //読み込み関数
    async function loadMore(): Promise<void> {
        moreBtn.disabled = true;
        message.hidden = true;
        try {
            const entries = await searchEntries(query, PAGE_SIZE, loaded);
            //1件ずつ箱に入れる
            for (const e of entries) {
                list.appendChild(createCard(e, query, options));
            }
            //取得できた件数を計算
            loaded += entries.length;
            //取得できた件数が０件なら続きはないのでmoreBtnは表示しない
            moreBtn.hidden = entries.length < PAGE_SIZE;

            //
            if (loaded === 0) {
                showMessage(`「${query}」を含む日記は、見つかりませんでした`, false);
            }
        } catch {
            showMessage("検索に失敗しました", true);
            moreBtn.hidden = false;
        } finally {
            moreBtn.disabled = false;
        }
    }

    //さらに表示を押したときのイベント登録
    moreBtn.addEventListener("click", loadMore);
    //最初の読み込み
    await loadMore();
}

//1件分のカード作成関数
function createCard(e: Entry, query: string, options?: option): HTMLElement {
    //すべてを入れる箱ボタン
    const card = document.createElement("a");
    card.className = "search__card";
    card.href = `#/entry/${e.date}`;
    if (options?.onSelect) {
        //もしonSelectがあるならイベントを登録
        card.addEventListener("click", (_event) => {
            //勝手にリロードなどをしないように設定
            _event.preventDefault();
            //onSelectを呼ぶ
            options.onSelect?.(e.date);
        });
    }

    //日付
    const date = document.createElement("div");
    date.className = "search__date";
    date.textContent = formatDateWithWeekday(e.date);
    //キーワードの前後の文
    const snippetEl = document.createElement("div");
    snippetEl.className = "search__snippet";
    //日記の５つの文章をつなげて、最初のキーワードの前後を切り出す
    const text = [e.body, e.did, e.regret, e.insight, e.worry].join("\n");
    const snippet = makeSnippet(text, splitTerms(query)[0]);
    //
    snippetEl.append(snippet.before);
    //
    if (snippet.match) {
        const mark = document.createElement("mark");
        mark.textContent = snippet.match;
        snippetEl.append(mark);
    }
    snippetEl.append(snippet.after);

    //cardに入れる
    card.appendChild(date);
    card.appendChild(snippetEl);

    //タグ追加
    //tagがあるときだけ表示する
    if (e.tags.length > 0) {
        const tagBox = document.createElement("div");
        tagBox.className = "search__tags";

        for (const t of e.tags) {
            const tagEl = document.createElement("span");
            tagEl.className = "search__tag";
            tagEl.textContent = `#${t}`;
            tagBox.appendChild(tagEl);
        }
        card.appendChild(tagBox);
    }

    //cardを返す
    return card;
}
