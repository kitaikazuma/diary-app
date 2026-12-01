import { supabase } from "./supabase";

//ログイン(失敗したら例外を投げる)
export async function signIn(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
}

//ログアウト
export async function signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
}

//今ログインしているか？　していなければnull
export async function getSession() {
    const { data } = await supabase.auth.getSession();
    return data.session;
}
