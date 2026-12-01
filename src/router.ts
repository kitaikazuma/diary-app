import { getSession } from "./api/auth";
import { renderLoginView } from "./views/loginView";
import { renderCalendarView } from "./views/calendarView";
import { renderEntryView } from "./views/entryView";

export function startRouter(app: HTMLElement): void {
    const render = async () => {
        //切り替え時に一度画面を空にする
        app.innerHTML = "";

        //未ログインならログイン画面だけを出す
        const session = await getSession();
        if (!session) {
            //成功したらもう一度renderを実行する
            renderLoginView(app, render);
            return;
        }

        const hash = location.hash; //例:#/entry/2026-11-27
        // '#/entry/YYYY-MM-DD' の形なら、日付を取り出す
        const match = hash.match(/^#\/entry\/(\d{4}-\d{2}-\d{2})$/);

        if (match) {
            renderEntryView(app, match[1]);
        } else {
            //ログアウト時にもログイン画面を描画
            renderCalendarView(app, { onLogout: render });
        }
    };

    //ハッシュが変わったら書き直す
    window.addEventListener("hashchange", render);
    //最初の表示
    render();
}
