//日記を見たり作成する画面

import { deleteEntry, getEntry, saveEntry } from "../api/entries";
import type { EntryFields, EntryMode, Satisfaction } from "../types/diary";
//css読み込み
import "../styles/entry.css";
import { getInputMode, setInputMode } from "../api/settings";
import { clearDraft, loadDraft, saveDraft, type DraftData } from "../api/draft";

//テンプレ記述用の項目
const TEMPLATE_FIELDS: {
    key: "did" | "regret" | "insight" | "worry";
    label: string;
    placeholder: string;
}[] = [
    { key: "did", label: "今日やったこと", placeholder: "例:○○をした" },
    { key: "regret", label: "うまくいかなかったこと", placeholder: "" },
    { key: "insight", label: "気づき・学び", placeholder: "" },
    { key: "worry", label: "悩み・モヤモヤ", placeholder: "" },
];

//
type EntryViewOptions = {
    onSaved?: () => void;
    onDeleted?: () => void;
};

export type EntryViewHandle = {
    isDirty: () => boolean;
    discardDraft: () => void;
};

export async function renderEntryView(
    container: HTMLElement,
    date: string,
    options?: EntryViewOptions,
): Promise<EntryViewHandle> {
    //日記があるか確認する
    const existing = await getEntry(date); //なければnull

    //すでにある日記はその記述方法で開く。なければ前回選んだ方法で開く
    let currentMode: EntryMode = existing?.mode ?? (await getInputMode());

    //今の予約番号を入れる変数
    let draftTimer: number | undefined;

    //各要素を作る
    //戻る
    const backBtn = document.createElement("button");
    backBtn.className = "entry__back-btn";
    backBtn.textContent = "＜カレンダー";
    //日付
    const titlecontainer = document.createElement("div");
    titlecontainer.className = "entry__title-container";
    const title = document.createElement("div");
    title.className = "entry__title";
    const [y, m, d] = date.split("-"); // ['2026', '11', '27']
    title.textContent = `${y}年${Number(m)}月${Number(d)}日`; // Number で '01' → 1 に直す
    titlecontainer.appendChild(title);

    //書きかけを復元する系の箱
    const draftbox = document.createElement("div");
    draftbox.className = "entry__draft-box";
    draftbox.hidden = true;
    //復元メッセージ
    const draftMessage = document.createElement("div");
    draftMessage.className = "entry__draft-message";
    draftMessage.textContent = "書きかけを復元しました";
    //復元するかどうかのボタン
    const draftDeleteBtn = document.createElement("button");
    draftDeleteBtn.textContent = "破棄して保存済みに戻す";
    draftDeleteBtn.type = "button";
    draftDeleteBtn.className = "entry__draft-delete-btn";

    //箱に入れる
    draftbox.appendChild(draftMessage);
    draftbox.appendChild(draftDeleteBtn);

    //記述方式切り替えボタンを入れる箱
    const modeSwitch = document.createElement("div");
    modeSwitch.className = "entry__mode";

    //記述方式のスイッチ
    const freeBtn = document.createElement("button");
    freeBtn.className = "entry__mode-btn";
    freeBtn.textContent = "自由記述";

    const templateBtn = document.createElement("button");
    templateBtn.className = "entry__mode-btn";
    templateBtn.textContent = "項目ごと";

    modeSwitch.appendChild(freeBtn);
    modeSwitch.appendChild(templateBtn);

    //満足度
    const satisfactionSelect = document.createElement("select");
    satisfactionSelect.className = "entry__satisfaction";
    //プルダウンの中身
    const _options = [
        ["", "未選択"],
        ["1", "不満"],
        ["2", "やや不満"],
        ["3", "普通"],
        ["4", "満足"],
        ["5", "大満足"],
    ];
    for (const [value, label] of _options) {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = label;
        satisfactionSelect.appendChild(opt);
    }
    satisfactionSelect.value = existing?.satisfaction ? String(existing.satisfaction) : ""; //既存の値を選ぶ

    //タグ
    //すでにある日記のtagがあれば取得
    let tagValues: string[] = existing?.tags ?? [];
    //入力欄
    const tagInput = document.createElement("input");
    tagInput.type = "text";
    tagInput.className = "entry__tag-input";
    tagInput.placeholder = "タグを入力してEnter  例：#趣味 等";
    //タグ関係を入れる箱
    const tagArea = document.createElement("div");
    tagArea.className = "entry__tags";
    //タグを並べる箱
    const tagList = document.createElement("div");
    tagList.className = "entry__tag-list";

    //---タグを並べていく関数---//
    function renderTags() {
        //表示されてるタグを掃除する
        tagList.textContent = "";
        //
        for (const t of tagValues) {
            //タグを表示する用の箱
            const tagEl = document.createElement("div");
            tagEl.className = "entry__tag";
            //タグの文字を表示する要素
            const tagtext = document.createElement("div");
            tagtext.textContent = t;
            tagtext.className = "entry__tag-text";
            //タグを消すボタン　×
            const tagDeleteBtn = document.createElement("button");
            tagDeleteBtn.textContent = "×";
            tagDeleteBtn.type = "button";
            tagDeleteBtn.setAttribute("aria-label", `タグ${t}を削除`);
            tagDeleteBtn.className = "entry__tag-delete";
            //バツボタンのイベント登録
            tagDeleteBtn.addEventListener("click", () => {
                tagValues = tagValues.filter((s) => s !== t);
                renderTags();
                //変更をローカルに保存
                scheduleDraftSave();
            });
            //箱に要素を入れる
            tagEl.appendChild(tagtext);
            tagEl.appendChild(tagDeleteBtn);
            tagList.appendChild(tagEl);
        }
    }
    //-------//
    //enterキーで追加するようにする
    tagInput.addEventListener("keydown", (e) => {
        //押したキーがEnterではないのなら終わる||変換中なら何もしない
        if (e.key !== "Enter" || e.isComposing) return;
        //勝手にリロードなどをされないようにする
        e.preventDefault();
        //タグを追加する関数
        addTagFromInput();
    });

    //タグを追加する処理
    function addTagFromInput() {
        //文の前後の空白を取る
        const tagTrim = tagInput.value.trim();
        //入力欄の先頭の#を取る　※正規表現 /.../囲った範囲が正規表現 ^文字の先頭 # #という文字 +直前の物が1回以上続く
        const newTag = tagTrim.replace(/^#+/, "");
        //文字列が空白なら終わり
        if (newTag === "") return;
        //includesは()の物があるか確認 あればtrueが返る
        if (tagValues.includes(newTag)) return;
        if (tagValues.length >= 10) return;
        //...はスプレッド構文→配列をばらして並べる。　その後newTagを足す
        tagValues = [...tagValues, newTag];
        //tagInputを初期化
        tagInput.value = "";
        //タグが変わったので描画更新
        renderTags();
        //変更をローカルに保存
        scheduleDraftSave();
    }

    //タグを並べる
    renderTags();

    tagArea.appendChild(tagInput);
    tagArea.appendChild(tagList);

    //記述欄の箱
    //自由記述の箱
    const freeArea = document.createElement("div");
    freeArea.className = "entry__free-area";
    //テンプレート記述の箱
    const templateArea = document.createElement("div");
    templateArea.className = "entry__template-area";
    //-----自由記述-----//
    //本文
    const mainText = document.createElement("textarea");
    mainText.className = "entry__maintext";
    //既存の文章を入れる
    mainText.value = existing?.body ?? "";
    //自由記述の箱に入れる
    freeArea.appendChild(mainText);

    //-----テンプレ記述-----//
    //４項目の入力用の
    const inputs: { key: keyof EntryFields; el: HTMLTextAreaElement }[] = [];
    //ループで入力欄を作っていく
    for (const field of TEMPLATE_FIELDS) {
        //ラベル
        const label = document.createElement("label");
        label.className = "entry__field-label";
        label.textContent = field.label;
        //テキストエリア
        const textarea = document.createElement("textarea");
        textarea.className = "entry__field-textarea";
        textarea.placeholder = field.placeholder;
        textarea.value = existing?.[field.key] ?? "";

        //箱に入れていく
        inputs.push({ key: field.key, el: textarea });
        templateArea.appendChild(label);
        templateArea.appendChild(textarea);
    }

    //記述方式切り替え処理
    function applyMode(mode: EntryMode): void {
        currentMode = mode;
        freeArea.hidden = mode !== "free";
        templateArea.hidden = mode !== "template";
        //選んでいる方のボタンに強調表示のクラスとaria-pressedをつける
        freeBtn.classList.toggle("entry__mode-btn--active", mode === "free");
        templateBtn.classList.toggle("entry__mode-btn--active", mode === "template");
        freeBtn.setAttribute("aria-pressed", String(mode === "free"));
        templateBtn.setAttribute("aria-pressed", String(mode === "template"));
    }

    //記述方式切り替えボタンのイベント登録
    //自由記述
    freeBtn.addEventListener("click", () => {
        applyMode("free");
        setInputMode("free"); //選んだ方法を覚える
    });
    //テンプレ記述
    templateBtn.addEventListener("click", () => {
        applyMode("template");
        setInputMode("template");
    });
    //最初の表示
    applyMode(currentMode);

    //保存ボタン
    const saveBtn = document.createElement("button");
    saveBtn.className = "entry__save-btn";
    saveBtn.classList = "btn-primary";
    saveBtn.textContent = "保存";
    //削除ボタン
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "entry__delete-btn";
    deleteBtn.classList = "btn-danger";
    deleteBtn.textContent = "削除";
    //保存・削除ボタンを入れる箱
    const actions = document.createElement("div");
    actions.className = "entry__actions";
    actions.appendChild(saveBtn);
    actions.appendChild(deleteBtn);

    //コンテナに各要素を入れる
    //PC版なら入れない
    if (options === undefined) {
        container.appendChild(backBtn);
    }
    container.appendChild(titlecontainer);
    container.appendChild(draftbox);
    container.appendChild(modeSwitch);
    container.appendChild(satisfactionSelect);
    container.appendChild(freeArea);
    container.appendChild(templateArea);
    container.appendChild(tagArea);
    container.appendChild(actions);

    let savedSnapshot = makeSnapshot();

    //
    const draft = loadDraft(date);
    if (draft) {
        //入力欄に入れる
        applyValues(draft);
        //記述モードも戻す
        applyMode(draft.mode);
        //戻した後の内容が同じならローカルは消す
        if (makeSnapshot() === savedSnapshot) {
            clearDraft(date);
        } else {
            draftbox.hidden = false;
        }
    }

    //破棄して保存に戻すボタンの処理
    draftDeleteBtn.addEventListener("click", () => {
        //保存済みの内容に戻す
        applyValues(JSON.parse(savedSnapshot));
        //予約中の保存を止める
        clearTimeout(draftTimer);
        //書きかけを消す
        clearDraft(date);
        //通知を消す
        draftbox.hidden = true;
    });

    //戻るボタンの処理
    backBtn.addEventListener("click", () => {
        location.hash = "#/";
    });

    //セーブボタンの処理
    saveBtn.addEventListener("click", async () => {
        //項目ごとの入力欄の値を集める
        const fields = { did: "", regret: "", insight: "", worry: "" };
        for (const { key, el } of inputs) {
            fields[key] = el.value;
        }

        //入力中のタグを保存
        addTagFromInput();

        saveBtn.disabled = true;
        try {
            await saveEntry({
                date,
                mode: currentMode,
                body: mainText.value,
                ...fields, // did, regret, insight, worry をまとめて入れる
                satisfaction:
                    satisfactionSelect.value === ""
                        ? null
                        : (Number(satisfactionSelect.value) as Satisfaction),
                tags: tagValues,
            });
            //保存したら記録を更新する
            savedSnapshot = makeSnapshot();
            //ローカルに保存する予約を消す
            clearTimeout(draftTimer);
            //ローカルストレージを空にする
            clearDraft(date);
            //通知を消す
            draftbox.hidden = true;
            //PCとスマホで処理を分ける
            if (options?.onSaved) {
                //onSavedを呼ぶ
                options.onSaved();
                saveBtn.textContent = "保存しました";
                saveBtn.disabled = false;
                setTimeout(() => {
                    saveBtn.textContent = "保存";
                }, 1500);
            } else {
                location.hash = "#/"; // 成功したときだけ、カレンダーに戻る
            }
        } catch {
            alert("保存に失敗しました。通信状況を確認して、もう一度試してください");
            saveBtn.disabled = false;
        }
    });

    //削除ボタンの処理
    deleteBtn.addEventListener("click", async () => {
        if (!confirm("この日の日記を削除しますか？")) return;
        try {
            await deleteEntry(date);
            //保存の予約を消す
            clearTimeout(draftTimer);
            //ローカルの保存を消す
            clearDraft(date);
            //PCとスマホで処理を分ける
            if (options?.onDeleted) {
                //onDeletedを呼ぶ
                options.onDeleted();
            } else {
                location.hash = "#/"; // 成功したときだけ、カレンダーに戻る
            }
        } catch {
            alert("削除に失敗しました。通信状況を確認して、もう一度試してください");
        }
    });

    //本文・日記の4項目・満足度・タグを一つの文字列にまとめる関数
    function makeSnapshot() {
        //必要項目を１つの文字列にする
        return JSON.stringify(collect());
    }

    //本文・日記の4項目・満足度・タグを一つにまとめる関数
    function collect(): Omit<DraftData, "mode" | "savedAt"> {
        //元の日記から必要項目を抽出
        const fields = { did: "", regret: "", insight: "", worry: "" };
        for (const { key, el } of inputs) {
            fields[key] = el.value;
        }
        //１まとまりの構造体にする
        const obj = {
            body: mainText.value,
            fields: fields,
            satisfaction: satisfactionSelect.value,
            tags: tagValues,
            pending: tagInput.value,
        };
        return obj;
    }

    //変更がある場合にローカルストレージに保存する関数
    function saveDraftNow() {
        //変更がない場合は、書きかけを消す
        if (makeSnapshot() === savedSnapshot) {
            clearDraft(date);
        } else {
            //変更がある場合は、書きかけを保存する
            saveDraft(date, {
                ...collect(),
                mode: currentMode,
                savedAt: new Date().toISOString(),
            });
        }
    }

    //0.5秒たったらsaveDraftNowを呼び出す
    function scheduleDraftSave() {
        clearTimeout(draftTimer);
        draftTimer = window.setTimeout(saveDraftNow, 500);
    }

    //ローカルストレージに保存されていた入力を入れる
    function applyValues(v: Omit<DraftData, "mode" | "savedAt">) {
        //項目をそれぞれ戻していく
        //本文
        mainText.value = v.body;
        //4項目
        for (const { key, el } of inputs) {
            el.value = v.fields[key];
        }
        //満足度
        satisfactionSelect.value = v.satisfaction;
        //タグ
        tagValues = v.tags;
        //タグの表示を更新
        renderTags();
        //入力途中のタグ
        tagInput.value = v.pending;
    }

    //満足度、自由記述欄、テンプレ記述欄、タグに変更があった場合にローカルに保存
    for (const el of [satisfactionSelect, freeArea, templateArea, tagArea]) {
        el.addEventListener("input", scheduleDraftSave);
        el.addEventListener("change", scheduleDraftSave);
    }

    return {
        isDirty: () => makeSnapshot() !== savedSnapshot,
        //ローカル保存を消す
        discardDraft: () => {
            clearTimeout(draftTimer);
            clearDraft(date);
        },
    };
}
