//検索機能の関数ライブラリ

//検索の特殊文字を普通の文字として扱うようにする関数
export function escapeLike(s: string): string {
    return s.replace(/[\\%_]/g, "\\$&");
}

//検索のキーワードをスペースで区切って語の配列にする
export function splitTerms(query: string): string[] {
    return query.split(/\s+/).filter(Boolean);
}

//文章から最初のキーワードの前後を切り出す
export function makeSnippet(text: string, term: string) {
    //改行や連続した空白を１つの空白に
    const flat = text.replace(/\s+/g, " ").trim();
    const index = flat.toLowerCase().indexOf(term.toLowerCase());
    if (index === -1) return { before: flat.slice(0, 60), match: "", after: "" };
    const start = Math.max(0, index - 20);
    const end = Math.min(flat.length, index + term.length + 40);
    return {
        before: (start > 0 ? "..." : "") + flat.slice(start, index),
        match: flat.slice(index, index + term.length),
        after: flat.slice(index + term.length, end) + (end < flat.length ? "..." : ""),
    };
}
