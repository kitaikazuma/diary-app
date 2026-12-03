import type { WeeklySummary, WeeklySummaryFields } from "../types/diary";
import { supabase } from "./supabase";

const COLUMNS =
    "week_start, did, regret, growth, stuck, worry, advice, entry_count, model, created_at, updated_at";

type SummaryRow = {
    week_start: string;
    did: string;
    regret: string;
    growth: string;
    stuck: string;
    worry: string;
    advice: string;
    entry_count: string;
    model: string;
    created_at: string;
    updated_at: string;
};

function toSummary(row: SummaryRow): WeeklySummary {
    return {
        weekStart: row.week_start,
        did: row.did,
        regret: row.regret,
        growth: row.growth,
        stuck: row.stuck,
        worry: row.stuck,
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
export async function updateSummary(weekStart: string, fields: WeeklySummaryFields): Promise<void> {
    const { error } = await supabase
        .from("weekly_summaries")
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq("week_start", weekStart);
    if (error) throw error;
}
