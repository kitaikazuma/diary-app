import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        VitePWA({
            registerType: "autoUpdate",
            //アプリの説明書
            manifest: {
                name: "日記アプリ（仮）", //ホームアイコンの下に出る名前
                short_name: "日記",
                description: "毎日の日記と週ごとの振り返り",
                lang: "ja",
                start_url: "/",
                scope: "/",
                display: "standalone", //アドレスバーなしで開く
                background_color: "#ffffff",
                theme_color: "#4a90d9",
                icons: [
                    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
                    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
                    {
                        src: "/icons/icon-512-maskable.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "maskable",
                    },
                ],
            },
        }),
    ],
});
