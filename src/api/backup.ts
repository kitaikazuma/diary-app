//バックアップ処理

import type { Entry } from "../types/diary";
import { getAllEntries } from "./entries";
import { getTodayString } from "../utils/date";

type BackupFile = {
    //形式のバージョン 将来項目が変わったときの目印
    version: 1;
    exportedAt: string;
    entries: Entry[];
};

//バックアップ書き出し（ダウンロード）処理
export async function downloadBackup(): Promise<void> {
    const backup: BackupFile = {
        version: 1,
        exportedAt: new Date().toISOString(),
        entries: await getAllEntries(),
    };

    //JSON文字列→ファイルのようなデータ→一時的なURL→ダウンロード
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `diary-backup-${getTodayString()}.json`;
    a.click();
    //一時的なURLを片付ける
    URL.revokeObjectURL(url);
}

//読み込み（検証付き）
//ファイルの中身を検証して日記の配列にする
export function parseBackup(text: string): Entry[] {
    const data = JSON.parse(text);
    //バージョンが合っているか、ファイル内の配列が合っているか
    if (data?.version !== 1 || !Array.isArray(data.entries)) {
        throw new Error("バックアップファイルの形式が正しくありません");
    }

    //data.entriesの1件ずつを確認する
    for (const e of data.entries) {
        //日付データが正しいか
        if (typeof e?.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) {
            throw new Error("日付の形式が正しくありません");
        }
        //文章データが正しいか
        if (typeof e.body !== "string") {
            throw new Error("本文が文字列ではありません");
        }
        //更新日時データが正しいか
        if (typeof e.updatedAt !== "string") {
            throw new Error("更新日時が正しくありません");
        }
    }

    return data.entries as Entry[];
}
