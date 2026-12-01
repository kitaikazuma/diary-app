//ログイン画面

import "../styles/login.css";
import { signIn } from "../api/auth";

export function renderLoginView(container: HTMLElement, onSuccess: () => void): void {
    //formを作る
    const form = document.createElement("form");
    form.className = "login";

    //タイトル
    const title = document.createElement("div");
    title.className = "login__title";
    title.textContent = "日記アプリ(仮)";

    //メール欄
    const mailLabel = document.createElement("label");
    mailLabel.htmlFor = "mail";
    mailLabel.textContent = "メールアドレス";
    const mail = document.createElement("input");
    mail.type = "email";
    mail.id = "mail"; //ラベル用
    mail.autocomplete = "username";
    mail.required = true;
    mail.className = "login__mail";

    //パスワード欄
    const passwordLabel = document.createElement("label");
    passwordLabel.htmlFor = "password";
    passwordLabel.textContent = "パスワード";
    const password = document.createElement("input");
    password.type = "password";
    password.id = "password"; //ラベル用
    password.autocomplete = "current-password";
    password.required = true;
    password.className = "login__password";

    //ログインボタン
    const loginBtn = document.createElement("button");
    loginBtn.className = "login__btn";
    loginBtn.textContent = "ログイン";
    loginBtn.type = "submit";

    //エラー表示
    const errorText = document.createElement("div");
    errorText.className = "login__error";
    errorText.textContent = "";

    //formに入れる
    form.appendChild(title);
    form.appendChild(mailLabel);
    form.appendChild(mail);
    form.appendChild(passwordLabel);
    form.appendChild(password);
    form.appendChild(loginBtn);
    form.appendChild(errorText);

    //フォームが送られたとき
    form.addEventListener("submit", async (e) => {
        //ページの再読み込みを止める
        e.preventDefault();
        //連打防止
        loginBtn.disabled = true;
        //エラー文を隠す
        errorText.hidden = true;
        errorText.textContent = "";
        try {
            await signIn(mail.value, password.value);
            onSuccess(); //成功したら画面を切り替える
        } catch (e) {
            // errorText.textContent = "メールアドレスまたはパスワードが正しくありません";
            // errorText.hidden = false;
            console.log("ログイン失敗の理由:", (e as Error).message); // ← 一時的に追加
            errorText.textContent = "メールアドレスまたはパスワードが正しくありません";
            errorText.hidden = false;
        } finally {
            loginBtn.disabled = false;
        }
    });
    container.appendChild(form);
}
