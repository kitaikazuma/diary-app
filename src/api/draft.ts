//途中保存用関数ライブラリ

import type { EntryFields, EntryMode } from "../types/diary";

//保存のキー
const KEY = "diary:draft:";

//途中保存するデータ
export type DraftData = {
    mode: EntryMode; //free/template
    body: string;
    fields: EntryFields; //did,regret,insight,worry
    satisfaction: string;
    tags: string[];
    pending: string; //入力途中のタグ
    savedAt: string; //保存した日時
};

//保存処理
export function saveDraft(date: string, data: DraftData): void {
    //データをjsonに変換
    const jsonData = JSON.stringify(data);
    try {
        //ローカルストレージに保存
        localStorage.setItem(KEY + date, jsonData);
    } catch {
        //特に何もしない
    }
}

//読み込む処理
export function loadDraft(date: string): DraftData | null {
    try {
        //ローカルストレージから取得
        const data = localStorage.getItem(KEY + date);
        //データが入っているなら
        if (data) {
            //JSON.parseで戻して返す
            return JSON.parse(data);
        } else {
            //データが入っていないならnullを返す
            return null;
        }
    } catch {
        //エラーが出たら何もしない
        return null;
    }
}

//その日の書きかけを消す処理
export function clearDraft(date: string): void {
    try {
        //キーの中身を消す
        localStorage.removeItem(KEY + date);
    } catch {
        //何もしない
    }
}

//すべての書きかけを消す処理
export function clearAllDrafts(): void {
    try {
        //ログアウト時にすべて消す
        //すべてのキー一覧を取得
        const allKeys = Object.keys(localStorage);
        for (let _key of allKeys) {
            //KEYで始まるか判定
            if (_key.startsWith(KEY)) {
                //
                localStorage.removeItem(_key);
            }
        }
    } catch {
        //何もしない
    }
}
