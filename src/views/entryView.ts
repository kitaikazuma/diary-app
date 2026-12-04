//日記を見たり作成する画面

import { deleteEntry, getEntry, saveEntry } from "../api/entries";
import type { EntryFields, EntryMode, Satisfaction } from "../types/diary";
//css読み込み
import "../styles/entry.css";
import { getInputMode, setInputMode } from "../api/settings";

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

export async function renderEntryView(container: HTMLElement, date: string): Promise<void> {
    //日記があるか確認する
    const existing = await getEntry(date); //なければnull

    //すでにある日記はその記述方法で開く。なければ前回選んだ方法で開く
    let currentMode: EntryMode = existing?.mode ?? (await getInputMode());
    //各要素を作る
    //戻る
    const backBtn = document.createElement("button");
    backBtn.className = "entry__back-btn";
    backBtn.textContent = "＜カレンダー";
    //日付
    const title = document.createElement("div");
    title.className = "entry__title";
    const [y, m, d] = date.split("-"); // ['2026', '11', '27']
    title.textContent = `${y}年${Number(m)}月${Number(d)}日`; // Number で '01' → 1 に直す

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
    const options = [
        ["", "未選択"],
        ["1", "不満"],
        ["2", "やや不満"],
        ["3", "普通"],
        ["4", "満足"],
        ["5", "大満足"],
    ];
    for (const [value, label] of options) {
        const opt = document.createElement("option");
        opt.value = value;
        opt.textContent = label;
        satisfactionSelect.appendChild(opt);
    }
    satisfactionSelect.value = existing?.satisfaction ? String(existing.satisfaction) : ""; //既存の値を選ぶ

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
    saveBtn.textContent = "保存";
    //削除ボタン
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "entry__delete-btn";
    deleteBtn.textContent = "削除";
    //保存・削除ボタンを入れる箱
    const actions = document.createElement("div");
    actions.className = "entry__actions";
    actions.appendChild(saveBtn);
    actions.appendChild(deleteBtn);

    //コンテナに各要素を入れる
    container.appendChild(backBtn);
    container.appendChild(title);
    container.appendChild(modeSwitch);
    container.appendChild(satisfactionSelect);
    container.appendChild(freeArea);
    container.appendChild(templateArea);
    container.appendChild(actions);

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
                tags: existing?.tags ?? [],
            });
            location.hash = "#/"; // 成功したときだけ、カレンダーに戻る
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
            location.hash = "#/";
        } catch {
            alert("削除に失敗しました。通信状況を確認して、もう一度試してください");
        }
    });
}
