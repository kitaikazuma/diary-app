import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

//設定もれにすぐに気づけるようにする
if (!url || !key) {
    throw new Error(".envにVITE_SUPABASE_URLとVITE_SPUBLISHABLE_KEYを設定してください");
}

export const supabase = createClient(url, key);
