import type { WeeklySummary, WeeklySummaryEdit } from "../types/diary";
import { supabase } from "./supabase";

const COLUMNS =
    "week_start, summary, did, regret, growth, stuck, worry, advice, entry_count, model, created_at, updated_at";

type SummaryRow = {
    week_start: string;
    summary: string;
    did: string;
    regret: string;
    insight: string;
    growth: string;
    stuck: string;
    worry: string;
    advice: string;
    entry_count: number;
    model: string;
    created_at: string;
    updated_at: string;
};

function toSummary(row: SummaryRow): WeeklySummary {
    return {
        weekStart: row.week_start,
        summary: row.summary,
        did: row.did,
        regret: row.regret,
        insight: row.insight,
        growth: row.growth,
        stuck: row.stuck,
        worry: row.worry,
        advice: row.advice,
        entryCount: row.entry_count,
        model: row.model,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

//保存済みのまとめを取得
export async function getSummary(weekStart: string): Promise<WeeklySummary | null> {
    const { data, error } = await supabase
        .from("weekly_summaries")
        .select(COLUMNS)
        .eq("week_start", weekStart)
        .maybeSingle();
    if (error) throw error;
    return data ? toSummary(data as SummaryRow) : null;
}

//AIにまとめを作ってもらう　同じ週があれば上書きされる
export async function generateSummary(weekStart: string): Promise<WeeklySummary> {
    const { data, error } = await supabase.functions.invoke("generate-weekly-summary", {
        body: { weekStart },
    });
    if (error) {
        //関数が返した日本語のエラーがあればそれを使う
        let message = "まとめの作成に失敗しました";
        const res = (error as { context?: unknown }).context;
        if (res instanceof Response) {
            const body = await res.json().catch(() => null);
            if (body?.error) message = body.error;
        }
        throw new Error(message);
    }
    return toSummary(data.summary as SummaryRow);
}

//自分で編集した内容を保存
export async function updateSummary(weekStart: string, fields: WeeklySummaryEdit): Promise<void> {
    const { error } = await supabase
        .from("weekly_summaries")
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq("week_start", weekStart);
    if (error) throw error;
}

//まとめを新しい州から順に取得する関数　limit:件数 offset何件目から ※52は約１年分
export async function getSummaries(limit: 52, offset = 0): Promise<WeeklySummary[]> {
    const { data, error } = await supabase
        .from("weekly_summaries")
        .select(COLUMNS)
        .order("week_start", { ascending: false }) //新しい順
        .range(offset, offset + limit - 1); //offset件目からlimit件目まで
    if (error) throw error;
    return (data as SummaryRow[]).map(toSummary);
}
