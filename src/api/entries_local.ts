//

import type { Entry, EntryInput } from "../types/diary";
import { makeDateString } from "../utils/date";

const STORAGE_KEY = "diary:entries";

//日付('YYYY-MM-DD')をキーに下辞書の形で保存する
type EntryMap = Record<string, Entry>;

function readAll(): EntryMap {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as EntryMap) : {};
    } catch {
        return {};
    }
}

function writeAll(map: EntryMap): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

//1日分を取得(なければ null)
export async function getEntry(date: string): Promise<Entry | null> {
    return readAll()[date] ?? null;
}

//指定した付きの日記を日付順に取得
export async function getEntriesByMonth(year: number, month: number): Promise<Entry[]> {
    //1日の日付文字列を作成
    const prefix = makeDateString(year, month, 1).slice(0, 7);
    //reaAll()で取得したデータからObj.valuesで値の配列を取り出す
    return (
        Object.values(readAll())
            //.filterでprefix(2026-11)で始まる要素だけを取り出す
            .filter((e) => e.date.startsWith(prefix))
            //日付を昇順に並べ替える
            .sort((a, b) => a.date.localeCompare(b.date))
    );
}

//保存
export async function saveEntry(input: EntryInput): Promise<Entry> {
    const map = readAll();
    const existing = map[input.date];
    const now = new Date().toISOString();

    const entry: Entry = {
        ...input,
        id: existing?.id ?? crypto.randomUUID(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
    };

    map[input.date] = entry;
    writeAll(map);
    return entry;
}

//削除
export async function deleteEntry(date: string): Promise<void> {
    const map = readAll();
    delete map[date];
    writeAll(map);
}

//全日記を日付順に取得
export async function getAllEntries(): Promise<Entry[]> {
    return Object.values(readAll()).sort((a, b) => a.date.localeCompare(b.date));
}

//まとめて取り込む（返り値：実際に取り込んだ件数）
export async function importEntries(entries: Entry[]): Promise<number> {
    const map = readAll();
    let count = 0;
    for (const e of entries) {
        const current = map[e.date];
        //同じ日付が無ければ追加、あれば更新日時が新しい方を残す
        if (!current || current.updatedAt < e.updatedAt) {
            map[e.date] = e;
            count++;
        }
    }
    //保存
    writeAll(map);
    return count;
}
