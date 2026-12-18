//週のまとめ画面
import { generateSummary, getSummary, updateSummary } from "../api/summaries";
import type { WeeklySummaryFields } from "../types/diary";
import { addDays, formatMonthDay } from "../utils/date";
import "../styles/weekly.css";

//6つの項目(キーと、表示名)
const FIELDS: { key: keyof WeeklySummaryFields; label: string }[] = [
    { key: "did", label: "やったこと" },
    { key: "regret", label: "反省点" },
    { key: "growth", label: "成長したこと" },
    { key: "stuck", label: "行き詰まっていること" },
    { key: "worry", label: "悩み" },
    { key: "advice", label: "アドバイス" },
];

//日記のサンプルが少ないとする閾値
const LOW_ENTRY_LIMIT = 2;

export async function renderWeeklyView(container: HTMLElement, weekStart: string): Promise<void> {
    //前の表示を消す(まとめを作ったあとの、作り直しにも使う)
    container.innerHTML = "";
    const weekEnd = addDays(weekStart, 6);

    //---ヘッダー(戻る・週の移動)---//
    const backBtn = document.createElement("button");
    backBtn.className = "weekly__back-btn";
    backBtn.textContent = "＜カレンダー";
    backBtn.addEventListener("click", () => {
        location.hash = "#/";
    });

    const prevWeekBtn = document.createElement("button");
    prevWeekBtn.className = "weekly__prev-week-btn";
    prevWeekBtn.textContent = "＜前の週";
    prevWeekBtn.addEventListener("click", () => {
        location.hash = `#/week/${addDays(weekStart, -7)}`;
    });

    //対象の週
    const weekTitle = document.createElement("div");
    weekTitle.className = "weekly__title";
    weekTitle.textContent = `${weekStart.slice(0, 4)}年${formatMonthDay(weekStart)} 〜 ${formatMonthDay(weekEnd)}`;

    const nextWeekBtn = document.createElement("button");
    nextWeekBtn.className = "weekly__next-week-btn";
    nextWeekBtn.textContent = "次の週＞";
    nextWeekBtn.addEventListener("click", () => {
        location.hash = `#/week/${addDays(weekStart, 7)}`;
    });

    //警告文
    const attention = document.createElement("div");
    attention.className = "weekly__attention";
    attention.hidden = true;

    const nav = document.createElement("div");
    nav.className = "weekly__nav";
    nav.appendChild(prevWeekBtn);
    nav.appendChild(weekTitle);
    nav.appendChild(nextWeekBtn);

    //メッセージ表示欄(エラーや、保存完了)
    const message = document.createElement("div");
    message.className = "weekly__message";
    message.hidden = true;
    function showMessage(text: string, isError: boolean): void {
        message.textContent = text;
        message.className = isError ? "weekly__message weekly__message--error" : "weekly__message";
        message.hidden = false;
    }

    //画面に置く(上から順に)
    container.appendChild(backBtn);
    container.appendChild(nav);
    container.appendChild(message);
    container.appendChild(attention);

    //まとめを AI に作ってもらう処理(「まとめを作る」と「再生成」で使う)
    async function generate(btn: HTMLButtonElement): Promise<void> {
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "作成中…(数十秒かかることがあります)";
        message.hidden = true;
        try {
            await generateSummary(weekStart);
            await renderWeeklyView(container, weekStart); //作り直して、表示する
        } catch (e) {
            showMessage((e as Error).message, true);
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }

    //---まとめを取得---//
    let summary;
    try {
        summary = await getSummary(weekStart);
    } catch {
        showMessage(
            "まとめの読み込みに失敗しました。通信状況を確認して、ページを更新してください",
            true,
        );
        return;
    }

    //---まとめが無いとき---//
    if (!summary) {
        const emptyText = document.createElement("div");
        emptyText.className = "weekly__empty";
        emptyText.textContent = "この週のまとめは、まだありません";

        const createBtn = document.createElement("button");
        createBtn.className = "weekly__create-btn";
        createBtn.textContent = "まとめを作る";
        createBtn.addEventListener("click", () => generate(createBtn));

        container.appendChild(emptyText);
        container.appendChild(createBtn);
        return;
    }

    //---まとめがあるとき---//
    //6項目の「ラベル+入力欄」を、ループで作る
    const inputs: { key: keyof WeeklySummaryFields; el: HTMLTextAreaElement }[] = [];
    for (const field of FIELDS) {
        const label = document.createElement("div");
        label.className = "weekly__label";
        label.textContent = field.label;

        const textarea = document.createElement("textarea");
        textarea.className = "weekly__textarea";
        textarea.value = summary[field.key];

        inputs.push({ key: field.key, el: textarea });
        container.appendChild(label);
        container.appendChild(textarea);
    }

    if (summary.entryCount < LOW_ENTRY_LIMIT) {
        attention.textContent = `※日記が${summary.entryCount}件と少ないため、まとめの内容が薄くなることがあります`;
        attention.hidden = false;
    }

    //保存ボタン
    const saveBtn = document.createElement("button");
    saveBtn.className = "weekly__save-btn";
    saveBtn.classList = "btn-primary";
    saveBtn.textContent = "保存";
    saveBtn.addEventListener("click", async () => {
        //入力欄の内容を集める
        const fields = {} as WeeklySummaryFields;
        for (const { key, el } of inputs) {
            fields[key] = el.value;
        }
        saveBtn.disabled = true;
        try {
            await updateSummary(weekStart, fields);
            showMessage("保存しました", false);
        } catch {
            showMessage("保存に失敗しました。通信状況を確認して、もう一度試してください", true);
        } finally {
            saveBtn.disabled = false;
        }
    });

    //再生成ボタン
    const regenerateBtn = document.createElement("button");
    regenerateBtn.className = "weekly__regenerate-btn";
    regenerateBtn.textContent = "再生成";
    regenerateBtn.addEventListener("click", async () => {
        if (!confirm("編集した内容は消えます。もう一度、まとめを作りますか？")) return;
        await generate(regenerateBtn);
    });

    const actions = document.createElement("div");
    actions.className = "weekly__actions";
    actions.appendChild(saveBtn);
    actions.appendChild(regenerateBtn);

    //その他の情報
    const info = document.createElement("div");
    info.className = "weekly__info";
    const updated = new Date(summary.updatedAt).toLocaleString("ja-JP");
    info.textContent = `日記${summary.entryCount}件をもとに作成 / モデル：${summary.model} / 更新：${updated}`;

    container.appendChild(actions);
    container.appendChild(info);
}
