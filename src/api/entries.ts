import type { Entry, EntryInput, EntryMode, Satisfaction } from "../types/diary";
import { supabase } from "./supabase";
import { addMonths, makeDateString } from "../utils/date";
import { escapeLike, splitTerms } from "../utils/text";

// 取得する列(user_id は、画面では使わないので除く)
const COLUMNS =
    "id, date, mode, body, did, regret, insight, worry, satisfaction, tags, created_at, updated_at";

// DB の1行の形(snake_case)
type EntryRow = {
    id: string;
    date: string;
    mode: EntryMode;
    body: string;
    did: string;
    regret: string;
    insight: string;
    worry: string;
    satisfaction: number | null;
    tags: string[];
    created_at: string;
    updated_at: string;
};

// DB の行 → アプリの Entry(camelCase)
function toEntry(row: EntryRow): Entry {
    return {
        id: row.id,
        date: row.date,
        mode: row.mode,
        body: row.body,
        did: row.did,
        regret: row.regret,
        insight: row.insight,
        worry: row.worry,
        satisfaction: row.satisfaction as Satisfaction | null,
        tags: row.tags,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

// 1日分を取得(なければ null)
export async function getEntry(date: string): Promise<Entry | null> {
    const { data, error } = await supabase
        .from("entries")
        .select(COLUMNS)
        .eq("date", date)
        .maybeSingle();
    if (error) throw error;
    return data ? toEntry(data as EntryRow) : null;
}

// 指定した月の日記を、日付順に取得(month は0始まり)
export async function getEntriesByMonth(year: number, month: number): Promise<Entry[]> {
    const start = makeDateString(year, month, 1);
    const next = addMonths(year, month, 1);
    const end = makeDateString(next.year, next.month, 1);

    const { data, error } = await supabase
        .from("entries")
        .select(COLUMNS)
        .gte("date", start) // start 以上
        .lt("date", end) // end 未満(翌月1日は含めない)
        .order("date");
    if (error) throw error;
    return (data as EntryRow[]).map(toEntry);
}

// 全件を日付順に取得
export async function getAllEntries(): Promise<Entry[]> {
    const { data, error } = await supabase.from("entries").select(COLUMNS).order("date");
    if (error) throw error;
    return (data as EntryRow[]).map(toEntry);
}

// 保存(同じ日付があれば上書き、なければ新規作成)
export async function saveEntry(input: EntryInput): Promise<Entry> {
    const { data, error } = await supabase
        .from("entries")
        .upsert(
            {
                date: input.date,
                mode: input.mode,
                body: input.body,
                did: input.did,
                regret: input.regret,
                insight: input.insight,
                worry: input.worry,
                satisfaction: input.satisfaction,
                tags: input.tags,
                updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,date" },
        )
        .select(COLUMNS)
        .single();
    if (error) throw error;
    return toEntry(data as EntryRow);
}

// 削除
export async function deleteEntry(date: string): Promise<void> {
    const { error } = await supabase.from("entries").delete().eq("date", date);
    if (error) throw error;
}

// まとめて取り込む(戻り値:実際に取り込んだ件数)
export async function importEntries(entries: Entry[]): Promise<number> {
    // 今ある日記の、日付ごとの更新時刻(ミリ秒)
    const existing = await getAllEntries();
    const updatedMap = new Map(existing.map((e) => [e.date, new Date(e.updatedAt).getTime()]));

    // 同じ日付がなければ追加、あれば更新日時が新しいものだけ
    const targets = entries.filter((e) => {
        const current = updatedMap.get(e.date);
        return current === undefined || current < new Date(e.updatedAt).getTime();
    });
    if (targets.length === 0) return 0;

    const rows = targets.map((e) => ({
        date: e.date,
        mode: e.mode ?? "free",
        body: e.body ?? "",
        did: e.did ?? "",
        regret: e.regret ?? "",
        insight: e.insight ?? "",
        worry: e.worry ?? "",
        satisfaction: e.satisfaction ?? null,
        tags: e.tags ?? [],
        created_at: e.createdAt,
        updated_at: e.updatedAt,
    }));

    const { error } = await supabase.from("entries").upsert(rows, { onConflict: "user_id,date" });
    if (error) throw error;
    return targets.length;
}

//キーワードで検索する。スペースで区切るとすべての語を含む日記だけになる
export async function searchEntries(query: string, limit = 30, offset = 0): Promise<Entry[]> {
    //entriesからCOLUMNSを取得する
    let q = supabase.from("entries").select(COLUMNS);
    //検索文字列から分割したキーワードを１つずつ取り出す
    for (const term of splitTerms(query)) {
        //特殊文字や大文字小文字区別せずに一致条件を入れる
        q = q.ilike("search_text", `%${escapeLike(term)}%`);
    }
    //date列と取得範囲を指定してsupabaseへ送信
    const { data, error } = await q
        //data列を新しい日付順に並べる
        .order("date", { ascending: false })
        //offset番目からlimit番目までの範囲を取得する
        .range(offset, offset + limit - 1);
    if (error) throw error;
    //取得したDB配列をEntryRow[]として返す
    return (data as EntryRow[]).map(toEntry);
}
