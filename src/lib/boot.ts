// このサーバーの処理（Vercel の関数）が起きた時刻。
// 呼ぶたびに同じ値なら、眠らずに起きつづけている。/warm と各画面で同じ値なら、同じ処理が両方を出している。
export const BOOT = new Date().toISOString();
