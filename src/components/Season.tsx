// 季節の飾り（クリスマス・正月・桜・梅雨・夏・秋）。
// <html> に季節の class（xmas / shogatsu / sakura / tsuyu / natsu / aki）が付いているあいだだけ見える（付け外しは SeasonScript が日付で行う）。
// 見た目の定義は globals.css の「クリスマス」「正月と桜」「梅雨・夏・秋」の節。

// 飾りを出す期間（日本時間。月日だけで判定する。年をまたぐ指定もできる）。
// 新しい季節を足すときは、ここに1行足し、部品と CSS を同じ「class で出し分ける」形で足す。
const SEASONS: [name: string, from: string, to: string][] = [
  ["xmas", "11-25", "12-25"],
  ["shogatsu", "12-26", "01-15"],
  ["sakura", "03-15", "04-15"],
  ["tsuyu", "06-01", "06-30"],
  ["natsu", "07-01", "08-31"],
  ["aki", "09-15", "11-24"],
];

// 画面を描く前に、今日の日付で <html> に class を付ける。
// ログイン画面のように作り置きされるページでも、開いた日の日付で決まるようにするため、ブラウザ側で動かす。
// 見た目を確かめたいときは、URL に ?season=sakura のように付けると、日付に関係なくその季節になる。
export function SeasonScript() {
  const code = `(function(){try{var s=${JSON.stringify(SEASONS)},p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tokyo"}).format(new Date()).slice(5),q=new URLSearchParams(location.search).get("season"),n="";for(var i=0;i<s.length;i++){var f=s[i][1],t=s[i][2];if(q?q===s[i][0]:f<=t?p>=f&&p<=t:p>=f||p<=t){n=s[i][0];break}}if(n)document.documentElement.classList.add(n)}catch(e){}})()`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

// 雪（桜の時期は花びら、秋は落ち葉として同じ粒を使う）。粒の位置・大きさ・速さは決め打ち（毎回同じ並びにして、描き直しでちらつかないように）
const FLAKES = Array.from({ length: 42 }, (_, i) => {
  // 0〜1 の決まった値。粒どうしが一直線に並ばないよう、よく散る式にする
  const r = (n: number) => {
    const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    left: `${(r(1) * 100).toFixed(2)}%`,
    size: `${(3 + r(2) * 6).toFixed(1)}px`,
    duration: `${(9 + r(3) * 12).toFixed(1)}s`,
    delay: `${(-r(4) * 20).toFixed(1)}s`,
    sway: `${(r(5) * 60 - 30).toFixed(0)}px`,
    opacity: (0.55 + r(6) * 0.45).toFixed(2),
  };
});

export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <i
          key={i}
          style={
            {
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: f.duration,
              animationDelay: f.delay,
              "--sway": f.sway,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

// ヘッダーの下に下げる飾り。クリスマスは電飾（2色の層を交互に光らせる）、正月はしめ縄、桜は花の枝、梅雨はしずく、夏は風鈴、秋はもみじの枝
export function Garland() {
  return (
    <>
      <div className="garland" aria-hidden="true">
        <span className="garland-a" />
        <span className="garland-b" />
      </div>
      <div className="shime" aria-hidden="true" />
      <div className="hanaeda" aria-hidden="true" />
      <div className="shizuku" aria-hidden="true" />
      <div className="fuurin" aria-hidden="true" />
      <div className="momijieda" aria-hidden="true" />
    </>
  );
}

// 見出しの上に積もった雪（桜の時期は花びら、秋は落ち葉）
export function SnowCap() {
  return (
    <>
      <span className="petalcap" aria-hidden="true" />
      <span className="leafcap" aria-hidden="true" />
      <svg className="snowcap" viewBox="0 0 400 18" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M0 0h400v7c-10 5-18-2-28 1s-14 9-26 5-12-7-24-4-16 8-28 5-10-8-24-6-14 8-26 6-14-9-28-6-12 8-26 5-12-8-24-6-16 9-28 6-12-7-24-5-14 8-26 6-12-7-22-4-12 6-16 2Z"
        fill="#FFFDF8"
      />
      </svg>
    </>
  );
}

// 小さなクリスマスツリー（ページ下の舞台に置く）
export function Tree({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 84" className={`xmas-only ${className}`} aria-hidden="true">
      <rect x="26" y="68" width="8" height="12" rx="1.5" fill="#6B4A2E" />
      <path d="M30 8 12 34h10L8 54h12L4 72h52L40 54h12L38 34h10Z" fill="#14463A" />
      <path d="M12 34h36M8 54h44" stroke="#0C3229" strokeWidth="1" opacity="0.5" />
      <path d="m30 1 2.2 4.6 5 .7-3.6 3.5.9 5L30 12.4 25.5 14.8l.9-5L22.8 6.3l5-.7Z" fill="#C9A862" className="twinkle" />
      <g className="twinkle">
        <circle cx="24" cy="30" r="2.2" fill="#B3263A" />
        <circle cx="38" cy="46" r="2.2" fill="#C9A862" />
        <circle cx="20" cy="62" r="2.2" fill="#FFFDF8" />
      </g>
      <g className="twinkle twinkle-late">
        <circle cx="34" cy="26" r="2.2" fill="#C9A862" />
        <circle cx="22" cy="46" r="2.2" fill="#FFFDF8" />
        <circle cx="40" cy="64" r="2.2" fill="#B3263A" />
        <circle cx="30" cy="56" r="2.2" fill="#B3263A" />
      </g>
    </svg>
  );
}

// 門松（正月。ページ下の舞台に置く）
export function Kadomatsu({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 84" className={`shogatsu-only ${className}`} aria-hidden="true">
      {/* 松 */}
      <g stroke="#14463A" strokeWidth="1.6" strokeLinecap="round">
        <path d="M17 60 5 47M17 60 3 54M17 60 9 42M17 60 14 40M17 60 2 61" />
        <path d="M43 60 55 47M43 60 57 54M43 60 51 42M43 60 46 40M43 60 58 61" />
      </g>
      {/* 竹（斜めに切った3本） */}
      <path d="M19 60V32l6-8v36Z" fill="#3C7A55" />
      <path d="M35 60V28l6-8v40Z" fill="#3C7A55" />
      <path d="M27 60V16l6-8v52Z" fill="#2F6B4F" />
      <g fill="#DCE8C6">
        <ellipse cx="22" cy="28" rx="2.6" ry="4.6" transform="rotate(37 22 28)" />
        <ellipse cx="38" cy="24" rx="2.6" ry="4.6" transform="rotate(37 38 24)" />
        <ellipse cx="30" cy="12" rx="2.6" ry="4.6" transform="rotate(37 30 12)" />
      </g>
      <path d="M19 44h6M35 42h6M27 36h6M27 50h6" stroke="#0C3229" strokeWidth="1" opacity="0.45" />
      {/* わらの土台と縄 */}
      <rect x="13" y="60" width="34" height="21" rx="3" fill="#C9A862" />
      <path d="M13 66h34M13 74h34" stroke="#8A6A2E" strokeWidth="1.4" />
      <path d="M18 60v21M24 60v21M30 60v21M36 60v21M42 60v21" stroke="#8A6A2E" strokeWidth="0.6" opacity="0.5" />
      {/* 紅白の梅 */}
      <g fill="#B3263A">
        <circle cx="21" cy="55.6" r="2" />
        <circle cx="23.3" cy="57.3" r="2" />
        <circle cx="22.4" cy="60" r="2" />
        <circle cx="19.6" cy="60" r="2" />
        <circle cx="18.7" cy="57.3" r="2" />
      </g>
      <circle cx="21" cy="58" r="1.1" fill="#E2B84B" />
      <g fill="#FFFDF8">
        <circle cx="39" cy="56.6" r="1.7" />
        <circle cx="41" cy="58" r="1.7" />
        <circle cx="40.2" cy="60.3" r="1.7" />
        <circle cx="37.8" cy="60.3" r="1.7" />
        <circle cx="37" cy="58" r="1.7" />
      </g>
      <circle cx="39" cy="58.6" r="0.9" fill="#E2B84B" />
    </svg>
  );
}

// 丸い葉むらの木。色を変えて、桜ともみじに使う
function RoundTree({ className, deep, mid, light }: { className: string; deep: string; mid: string; light: string }) {
  return (
    <svg viewBox="0 0 60 84" className={className} aria-hidden="true">
      <path d="M27 81c1-13-1-22 1-32l-9-9 2-2 8 7 1-9h3l1 8 8-8 2 2-9 10c1 10 0 20 2 33Z" fill="#6B4A2E" />
      <g fill={deep}>
        <circle cx="16" cy="34" r="10" />
        <circle cx="44" cy="32" r="10" />
        <circle cx="30" cy="16" r="12" />
      </g>
      <g fill={mid}>
        <circle cx="22" cy="24" r="10" />
        <circle cx="39" cy="22" r="10" />
        <circle cx="30" cy="34" r="9" />
        <circle cx="10" cy="28" r="6" />
        <circle cx="50" cy="26" r="6" />
      </g>
      <g fill={light}>
        <circle cx="26" cy="18" r="5" />
        <circle cx="40" cy="28" r="4" />
        <circle cx="17" cy="32" r="3.5" />
      </g>
      {/* ひらひら落ちる花びら・葉 */}
      <g fill={deep} className="twinkle">
        <path d="M8 52c2-2 5-1 6 1-2 2-5 1-6-1ZM46 60c2-2 5-1 6 1-2 2-5 1-6-1Z" />
      </g>
      <g fill={mid} className="twinkle twinkle-late">
        <path d="M50 46c2-2 5-1 6 1-2 2-5 1-6-1ZM12 66c2-2 5-1 6 1-2 2-5 1-6-1Z" />
      </g>
    </svg>
  );
}

// 桜の木（桜の時期。ページ下の舞台に置く）
export function SakuraTree({ className = "" }: { className?: string }) {
  return <RoundTree className={`sakura-only ${className}`} deep="#EFA9B8" mid="#F6C9D3" light="#FBE6EA" />;
}

// もみじの木（秋）
export function MomijiTree({ className = "" }: { className?: string }) {
  return <RoundTree className={`aki-only ${className}`} deep="#B3263A" mid="#D9772B" light="#E0A030" />;
}

// ひまわり（夏）
export function Himawari({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 84" className={`natsu-only ${className}`} aria-hidden="true">
      <path d="M30 82V34" stroke="#2F6B4F" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 62c-12-2-17-9-18-15 9 0 16 4 18 15ZM30 54c11-1 16-7 18-13-9 0-15 3-18 13Z" fill="#3C7A55" />
      <g fill="#E8B62E">
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx="30" cy="9" rx="3.6" ry="8" transform={`rotate(${(360 / 14) * i} 30 24)`} />
        ))}
      </g>
      <circle cx="30" cy="24" r="8.5" fill="#6B4A2E" />
      <circle cx="30" cy="24" r="5" fill="#8A6A2E" opacity="0.6" />
    </svg>
  );
}

// あじさい（梅雨）
export function Ajisai({ className = "" }: { className?: string }) {
  // 小さな花を、決まった位置に並べて丸い花にする
  const ball = (cx: number, cy: number, r: number, fill: string, dot: string) => (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={fill} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i * 137.5 * Math.PI) / 180;
        const d = r * 0.72 * Math.sqrt((i + 0.5) / 9);
        return <circle key={i} cx={(cx + Math.cos(a) * d).toFixed(1)} cy={(cy + Math.sin(a) * d).toFixed(1)} r={r * 0.2} fill={dot} />;
      })}
    </g>
  );
  return (
    <svg viewBox="0 0 60 84" className={`tsuyu-only ${className}`} aria-hidden="true">
      <path d="M30 82V58M18 82l6-22M42 82l-6-24" stroke="#2F6B4F" strokeWidth="2" strokeLinecap="round" />
      <g fill="#3C7A55">
        <ellipse cx="10" cy="66" rx="9" ry="5" transform="rotate(-25 10 66)" />
        <ellipse cx="50" cy="66" rx="9" ry="5" transform="rotate(25 50 66)" />
        <ellipse cx="30" cy="72" rx="9" ry="5" />
      </g>
      {ball(18, 50, 11, "#9B8AC9", "#CFC4EA")}
      {ball(42, 48, 11, "#7C8FC4", "#C3CEEE")}
      {ball(30, 34, 12, "#6FA8C9", "#C5E0EE")}
    </svg>
  );
}
