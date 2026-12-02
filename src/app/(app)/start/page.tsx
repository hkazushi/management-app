import Loading from "../loading";

// ホーム画面のアイコンから開いたときの入口。
// ここはサーバーの処理を通らない、作り置きの画面（ログインの確認もしない。中身のデータは無い）。
// すぐに待ち受けの絵を出し、描き終わってから本当のホーム（/）へ移る。
// こうしないと、しばらく使っていないあとの起動で、サーバーが起きるまで真っ白な画面で待つことになる。
export const dynamic = "force-static";

// 一度描かせてから移る（描く前に移ると、白い画面のまま待つことになる）。
// 画面が裏にあると描画の合図が来ないので、時間でも移るようにしておく。
const GO = `(function(){var d=false;function go(){if(d)return;d=true;location.replace("/");}requestAnimationFrame(function(){requestAnimationFrame(go);});setTimeout(go,400);})();`;

export default function StartPage() {
  return (
    <>
      <Loading />
      <script dangerouslySetInnerHTML={{ __html: GO }} />
    </>
  );
}
