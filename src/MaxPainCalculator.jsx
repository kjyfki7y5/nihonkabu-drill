import { useState, useMemo } from "react";

const V = {
  bg: "#0d1117",
  card: "#161b22",
  border: "#21262d",
  borderLight: "#30363d",
  text: "#e6edf3",
  textSub: "#8b949e",
  textDim: "#484f58",
  green: "#00c896",
  red: "#f6465d",
  yellow: "#f0b90b",
  accent: "#58a6ff",
  font: "'JetBrains Mono', 'Fira Code', monospace",
  fontSans: "'DM Sans', 'Noto Sans JP', sans-serif",
};

// サンプルデータ（日経225オプション風）
const SAMPLE_DATA = `権利行使価格,コール建玉,プット建玉
30000,1200,8500
30500,1500,7200
31000,2800,6800
31500,3200,5500
32000,4500,5200
32500,5100,4800
33000,6200,4200
33500,7800,3500
34000,8500,2800
34500,9200,2200
35000,10500,1800
35500,8800,1500
36000,7200,1200
36500,5500,900
37000,4200,600`;

function parseData(text) {
  const lines = text.trim().split("\n");
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    // ヘッダー行をスキップ
    if (line.includes("権利行使") || line.includes("Strike") || line.includes("strike")) continue;
    const parts = line.split(/[,\t\s]+/).map(s => s.replace(/,/g, ""));
    const nums = parts.map(Number).filter(n => !isNaN(n) && n >= 0);
    if (nums.length >= 3) {
      rows.push({ strike: nums[0], callOI: nums[1], putOI: nums[2] });
    }
  }
  return rows;
}

function calculateMaxPain(data) {
  if (data.length === 0) return null;

  const results = [];

  for (const target of data) {
    const expiryPrice = target.strike;
    let totalPain = 0;

    for (const row of data) {
      // コール側の損失（コール売り手の利益 = コール買い手の損失）
      // 満期価格がストライクより上の場合、コール保有者は利益を得る（＝売り手の支払い）
      // マックスペインでは、オプション買い手の損失を最大化する価格を探す
      // → 各ストライクでITMになるオプションの支払額を合計
      if (expiryPrice > row.strike) {
        // コールがITM: コール保有者の利益
        totalPain += (expiryPrice - row.strike) * row.callOI;
      }
      if (expiryPrice < row.strike) {
        // プットがITM: プット保有者の利益
        totalPain += (row.strike - expiryPrice) * row.putOI;
      }
    }

    results.push({ strike: expiryPrice, totalPain, callOI: target.callOI, putOI: target.putOI });
  }

  // 最小の totalPain がマックスペイン（オプション買い手の利益が最小＝損失最大の価格）
  const minPain = Math.min(...results.map(r => r.totalPain));
  const maxPainResult = results.find(r => r.totalPain === minPain);

  return { results, maxPain: maxPainResult };
}

export default function MaxPainCalculator({ onBack }) {
  const [rawText, setRawText] = useState(SAMPLE_DATA);
  const [calculated, setCalculated] = useState(false);

  const data = useMemo(() => parseData(rawText), [rawText]);
  const result = useMemo(() => (calculated ? calculateMaxPain(data) : null), [data, calculated]);

  const maxPainVal = result?.maxPain?.totalPain ?? 0;
  const maxResult = result ? Math.max(...result.results.map(r => r.totalPain)) : 0;

  const base = {
    minHeight: "100vh", background: V.bg, color: V.text, fontFamily: V.fontSans,
    fontSize: 13, lineHeight: 1.6,
  };
  const container = { maxWidth: 600, margin: "0 auto", padding: "0 12px" };

  return (
    <div style={base}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&display=swap" rel="stylesheet" />
      <div style={container}>
        {/* Header */}
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "16px 0 12px",
        }}>
          <button onClick={onBack} style={{
            background: "none", border: "none", color: V.text, fontSize: 14,
            cursor: "pointer", fontFamily: V.fontSans, padding: 0,
          }}>← ホーム</button>
        </div>

        {/* Title */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: V.accent, fontFamily: V.font, letterSpacing: 2 }}>
            MAX PAIN CALCULATOR
          </div>
          <div style={{ fontSize: 13, color: V.textSub, fontFamily: V.fontSans, marginTop: 4 }}>
            日経225オプション マックスペイン算出ツール
          </div>
        </div>

        {/* 説明 */}
        <div style={{
          background: V.card, border: `1px solid ${V.border}`, borderRadius: 8,
          padding: "12px 16px", marginBottom: 16, fontSize: 12, color: V.textSub,
          lineHeight: 1.8,
        }}>
          <div style={{ color: V.yellow, fontWeight: 700, fontFamily: V.font, marginBottom: 4, fontSize: 11 }}>
            MAX PAIN とは？
          </div>
          オプションの売り手（ライター）の利益が最大化される＝買い手の損失が最大化される原資産価格のこと。
          SQ（特別清算指数）算出日に向けて、この価格に引き寄せられる傾向があるとされています。
        </div>

        {/* データ入力 */}
        <div style={{
          background: V.card, border: `1px solid ${V.border}`, borderRadius: 8,
          padding: "16px", marginBottom: 16,
        }}>
          <div style={{
            fontSize: 12, color: V.textSub, fontFamily: V.font, marginBottom: 8,
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <span>DATA INPUT（CSV / TSV）</span>
            <button onClick={() => { setRawText(SAMPLE_DATA); setCalculated(false); }} style={{
              background: "none", border: `1px solid ${V.border}`, color: V.textSub,
              fontSize: 10, cursor: "pointer", fontFamily: V.font, padding: "3px 8px",
              borderRadius: 3,
            }}>サンプル</button>
          </div>
          <div style={{ fontSize: 11, color: V.textDim, marginBottom: 8, lineHeight: 1.6 }}>
            形式: 権利行使価格, コール建玉, プット建玉（1行目ヘッダー可）
          </div>
          <textarea
            value={rawText}
            onChange={e => { setRawText(e.target.value); setCalculated(false); }}
            style={{
              width: "100%", minHeight: 180, background: V.bg, color: V.text,
              border: `1px solid ${V.border}`, borderRadius: 6, padding: "10px",
              fontFamily: V.font, fontSize: 12, resize: "vertical",
              lineHeight: 1.6, boxSizing: "border-box",
            }}
            placeholder="30000,1200,8500&#10;30500,1500,7200&#10;..."
          />
          <div style={{ fontSize: 11, color: V.textDim, marginTop: 4 }}>
            {data.length > 0 ? `${data.length} 行のデータを検出` : "有効なデータがありません"}
          </div>
        </div>

        {/* 計算ボタン */}
        <button
          onClick={() => setCalculated(true)}
          disabled={data.length === 0}
          style={{
            width: "100%", padding: "16px", borderRadius: 8, cursor: data.length > 0 ? "pointer" : "not-allowed",
            background: data.length > 0 ? `linear-gradient(135deg, ${V.accent}, #3b82f6)` : V.card,
            border: "none", color: data.length > 0 ? "#fff" : V.textSub, fontFamily: V.font,
            fontSize: 15, fontWeight: 700, letterSpacing: 2,
            boxShadow: data.length > 0 ? `0 0 20px ${V.accent}30` : "none",
            marginBottom: 20,
          }}
        >
          CALCULATE MAX PAIN
        </button>

        {/* 結果 */}
        {result && result.maxPain && (
          <>
            {/* マックスペイン結果 */}
            <div style={{
              background: `linear-gradient(135deg, ${V.accent}15, ${V.green}10)`,
              border: `2px solid ${V.accent}`,
              borderRadius: 12, padding: "24px", marginBottom: 20,
              textAlign: "center",
            }}>
              <div style={{ fontSize: 11, color: V.textSub, fontFamily: V.font, letterSpacing: 2, marginBottom: 8 }}>
                MAX PAIN PRICE
              </div>
              <div style={{
                fontSize: 36, fontWeight: 800, color: V.accent, fontFamily: V.font,
                textShadow: `0 0 20px ${V.accent}40`,
              }}>
                ¥{result.maxPain.strike.toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: V.textSub, fontFamily: V.font, marginTop: 8 }}>
                Total Pain at Max Pain: {(result.maxPain.totalPain / 1e6).toFixed(1)}M
              </div>
            </div>

            {/* 棒グラフ風の表示 */}
            <div style={{
              background: V.card, border: `1px solid ${V.border}`, borderRadius: 10,
              overflow: "hidden", marginBottom: 20,
            }}>
              <div style={{
                padding: "12px 16px", fontSize: 12, fontFamily: V.font, color: V.textSub,
                borderBottom: `1px solid ${V.border}`, letterSpacing: 1,
              }}>
                PAIN BY STRIKE PRICE
              </div>
              {result.results.map((r, i) => {
                const isMaxPain = r.strike === result.maxPain.strike;
                const barWidth = maxResult > 0 ? (r.totalPain / maxResult) * 100 : 0;
                return (
                  <div key={i} style={{
                    padding: "8px 16px",
                    borderBottom: i < result.results.length - 1 ? `1px solid ${V.border}` : "none",
                    background: isMaxPain ? `${V.accent}15` : "transparent",
                    display: "flex", alignItems: "center", gap: 12,
                  }}>
                    <div style={{
                      width: 70, fontSize: 12, fontFamily: V.font, fontWeight: isMaxPain ? 700 : 400,
                      color: isMaxPain ? V.accent : V.text, flexShrink: 0,
                    }}>
                      {r.strike.toLocaleString()}
                    </div>
                    <div style={{ flex: 1, position: "relative", height: 20 }}>
                      <div style={{
                        position: "absolute", top: 0, left: 0, height: "100%",
                        width: `${barWidth}%`,
                        background: isMaxPain
                          ? `linear-gradient(90deg, ${V.accent}, ${V.accent}80)`
                          : `linear-gradient(90deg, ${V.textDim}, ${V.textDim}60)`,
                        borderRadius: 3,
                        transition: "width 0.5s ease",
                      }} />
                    </div>
                    <div style={{
                      width: 60, textAlign: "right", fontSize: 10, fontFamily: V.font,
                      color: isMaxPain ? V.accent : V.textSub, flexShrink: 0,
                    }}>
                      {(r.totalPain / 1e6).toFixed(1)}M
                    </div>
                    {isMaxPain && (
                      <div style={{
                        fontSize: 9, padding: "2px 6px", borderRadius: 3,
                        background: V.accent, color: "#000", fontWeight: 700,
                        fontFamily: V.font, flexShrink: 0,
                      }}>
                        MIN
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* データテーブル */}
            <div style={{
              background: V.card, border: `1px solid ${V.border}`, borderRadius: 10,
              overflow: "hidden", marginBottom: 20,
            }}>
              <div style={{
                padding: "12px 16px", fontSize: 12, fontFamily: V.font, color: V.textSub,
                borderBottom: `1px solid ${V.border}`, letterSpacing: 1,
              }}>
                DETAIL TABLE
              </div>
              {/* ヘッダー */}
              <div style={{
                display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1.2fr",
                padding: "8px 16px", fontSize: 10, color: V.textDim,
                fontFamily: V.font, letterSpacing: 0.5,
                borderBottom: `1px solid ${V.border}`,
              }}>
                <span>STRIKE</span>
                <span style={{ textAlign: "right" }}>CALL OI</span>
                <span style={{ textAlign: "right" }}>PUT OI</span>
                <span style={{ textAlign: "right" }}>TOTAL PAIN</span>
              </div>
              {result.results.map((r, i) => {
                const isMaxPain = r.strike === result.maxPain.strike;
                return (
                  <div key={i} style={{
                    display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1.2fr",
                    padding: "8px 16px", fontSize: 12,
                    borderBottom: i < result.results.length - 1 ? `1px solid ${V.border}` : "none",
                    background: isMaxPain ? `${V.accent}15` : "transparent",
                    fontFamily: V.font,
                  }}>
                    <span style={{ fontWeight: isMaxPain ? 700 : 400, color: isMaxPain ? V.accent : V.text }}>
                      {r.strike.toLocaleString()}
                    </span>
                    <span style={{ textAlign: "right", color: V.green }}>
                      {r.callOI.toLocaleString()}
                    </span>
                    <span style={{ textAlign: "right", color: V.red }}>
                      {r.putOI.toLocaleString()}
                    </span>
                    <span style={{ textAlign: "right", color: isMaxPain ? V.accent : V.textSub }}>
                      {r.totalPain.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}
