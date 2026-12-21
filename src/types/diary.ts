//入力モード(自由記述/テンプレ)
export type EntryMode = "free" | "template";
//気分
export type Satisfaction = 1 | 2 | 3 | 4 | 5;

//日記1日分
export interface Entry {
    id: string;
    date: string; // 'YYYY-MM-DD' の形式
    mode: EntryMode;
    body: string; // 自由記述の本文
    did: string; // テンプレ:今日やったこと
    regret: string; // テンプレ:うまくいかなかったこと
    insight: string; // テンプレ:気づき・学び
    worry: string; // テンプレ:悩み・モヤモヤ
    satisfaction: Satisfaction | null; // 未入力なら null
    tags: string[];
    createdAt: string; // ISO形式の日時文字列
    updatedAt: string;
}

// 保存時に渡す形(id・作成日時・更新日時は api 側で自動で付ける)
//Omit<A,'x'|'y'>は型Aからxとyを除いた方を作る書き方
export type EntryInput = Omit<Entry, "id" | "createdAt" | "updatedAt">;

//週次サマリー1週間分
export interface WeeklySummary {
    weekStart: string;
    summary: string;
    did: string;
    regret: string;
    insight: string;
    growth: string;
    stuck: string;
    worry: string;
    advice: string;
    entryCount: number;
    model: string;
    createdAt: string;
    updatedAt: string;
}

// 編集できる6項目
export type WeeklySummaryFields = Pick<
    WeeklySummary,
    "did" | "regret" | "growth" | "stuck" | "worry" | "advice"
>;

export type EntryFields = Pick<WeeklySummary, "did" | "regret" | "insight" | "worry">;

//編集して保存できる項目(新しい形は summary、昔の形は6項目)
export type WeeklySummaryEdit = Partial<
    Pick<WeeklySummary, "summary" | "did" | "regret" | "growth" | "stuck" | "worry" | "advice">
>;
