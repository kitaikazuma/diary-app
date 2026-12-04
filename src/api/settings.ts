//日記の記述方法の設定

import type { EntryMode } from "../types/diary";

const KEY = "diary:inputMode";

//前回選んだ入力方法
export async function getInputMode(): Promise<EntryMode> {
    try {
        return localStorage.getItem(KEY) === "template" ? "template" : "free";
    } catch {
        return "free";
    }
}

//入力方法を覚える
export async function setInputMode(mode: EntryMode): Promise<void> {
    try {
        localStorage.setItem(KEY, mode);
    } catch {
        //何もしない
    }
}
