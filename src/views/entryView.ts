//日記を見たり作成する画面

import { deleteEntry, getEntry, saveEntry } from "../api/entries";
import type { Satisfaction } from "../types/diary";
//css読み込み
import "../styles/entry.css";

export async function renderEntryView(container: HTMLElement, date: string): Promise<void> {
    //日記があるか確認する
    const existing = await getEntry(date); //なければnull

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

    //本文
    const mainText = document.createElement("textarea");
    mainText.className = "entry__maintext";
    //既存の文章を入れる
    mainText.value = existing?.body ?? "";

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
    container.appendChild(satisfactionSelect);
    container.appendChild(mainText);
    container.appendChild(actions);

    //戻るボタンの処理
    backBtn.addEventListener("click", () => {
        location.hash = "#/";
    });

    //セーブボタンの処理
    saveBtn.addEventListener("click", async () => {
        const moodValue = satisfactionSelect.value; // '' か '1'〜'5'

        try {
            await saveEntry({
                date,
                mode: "free",
                body: mainText.value,
                // テンプレ用の項目は、既存の値を引き継ぐ(あとでテンプレモードを作るため)
                did: existing?.did ?? "",
                regret: existing?.regret ?? "",
                insight: existing?.insight ?? "",
                worry: existing?.worry ?? "",
                satisfaction: moodValue === "" ? null : (Number(moodValue) as Satisfaction),
                tags: existing?.tags ?? [],
            });
        } catch (e) {
            alert("保存に失敗しました。通信状況を確認して、もう一度試してください");
        }

        location.hash = "#/"; // 保存したらカレンダーに戻る
    });

    //削除ボタンの処理
    deleteBtn.addEventListener("click", async () => {
        if (!confirm("この日の日記を削除しますか？")) return;
        await deleteEntry(date);
        location.hash = "#/";
    });
}
