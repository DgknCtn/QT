import { Callout, Card, Table } from "./ui";

export function Katman2() {
  const tools = [
    {
      name: "SSMT", full: "Sequential SMT", rev: "Reversal (konfirme varsa)", prereq: "Önceki çeyrek H/L",
      desc: "Korelasyon kırılması zamanla birleşince: divergence çeyrekler ARASINDA + önceki çeyreğin gerçek H/L&apos;sinde (random swing&apos;de OLMAZ). SSMT beklemek = doğru zamanı beklemek.",
      rules: [
        "3 işlev: Bias konfirme + Narrative konfirme + doğru zamanı getirir",
        "LTF, HTF&apos;yi konfirme etmeli; etmezse retracement trade&apos;i (reversal değil)",
        "SSMT 4 adımlı süzgeç: (1) hangi cycle? (2) önceki çeyreğin H/L&apos;sinde mi? (3) doğru TF&apos;de mi? (4) narrative&apos;le uyumlu mu?",
        "Gap içi SSMT (HTF SMTF) çok daha yüksek olasılıklı",
        "En güçlü: Q3-Q4 arası",
      ],
    },
    {
      name: "HSSMT", full: "Hidden SSMT", rev: "Reversal", prereq: "SSMT + gövde",
      desc: "Normal SSMT fitile bakar; HSSMT gövdeye (body) bakar. Line grafiğine al veya fitilleri kapat. Algoritma fitili eşitleyip yanıltabilir — gövdede ortaya çıkar.",
      rules: [],
    },
    {
      name: "PSP", full: "Precision Swing Point", rev: "Reversal", prereq: "Narrative",
      desc: "3 mumluk formasyon. Ortadaki (swing) mum korele assetlerde aynı yerde — biri upclose, diğeri downclose. Doji&apos;li PSP daha yüksek olasılıklı. 3 asset&apos;in hepsinde şart DEĞİL.",
      rules: [
        "PSP swing noktada OLMALI (PRC&apos;den ayıran fark)",
        "Bearish PSP ≠ short, Bullish PSP ≠ long — narrative esasında kullanılır",
        "PSP&apos;den direkt girme, sonraki muma bak",
        "PSP ↔ SSMT karşılıklı konfirme",
      ],
    },
    {
      name: "PRC", full: "Precision Candle", rev: "Continuation", prereq: "—",
      desc: "PSP swing noktada, PRC swing noktada DEĞİL. Continuation için. Entry: body kapanışı → PRC&apos;ye limit, stop PRC&apos;nin 1 tık dışı. Çok dar stop = yüksek RR.",
      rules: ["SSMT&apos;ler ve 4H SMTF PRC&apos;yi konfirme eder"],
    },
    {
      name: "PG", full: "Precision Gap", rev: "Güçlü/zayıf bulma", prereq: "SSMT (şart)",
      desc: "Gap BİR asset&apos;te VAR, ötekilerinde YOK (aynı zaman + aynı TF). En güçlü/zayıf asset&apos;i bulur.",
      rules: ["Yalnızca SSMT varsa geçerli", "Entry için sonraki FVG daha mantıklı", "Gap stoplu gir; stop çok uzaksa alma"],
    },
    {
      name: "SMTF", full: "SMT Failure", rev: "Continuation", prereq: "SSMT (şart)",
      desc: "Gap ÜÇÜNDE DE var, ama biri/ikisi gap&apos;i DOLDURURKEN öteki doldurmadan trend yönüne gidiyor. Odin&apos;in continuation için en sevdiği.",
      rules: ["Yalnızca SSMT varsa önemli", "PG vs SMTF: PG&apos;de gap hiç yok (varlık asimetrisi); SMTF&apos;de gap var ama doldurulmuyor (doldurma asimetrisi)"],
    },
    {
      name: "SD", full: "Swing Divergence", rev: "Reversal", prereq: "SSMT/DFR/Main DOL + önceki mum PSP",
      desc: "Biri önceki mumun H/L&apos;sini alırken diğeri almıyor; ya da biri koruma yaparken öteki Turtle Soup.",
      rules: [
        "Tek başına asla sinyal değil",
        "NY: 9:30 öncesi SD = analiz, 9:30 sonrası SD = entry",
        "Accumulation&apos;da KULLANMA — sadece reversal noktalarında",
        "İstisna: Soup olunan SD mumu PSP ise TF alignment&apos;sız direkt entry",
      ],
    },
    {
      name: "O/C Div", full: "Open/Close Divergence", rev: "Reversal", prereq: "SSMT + PSP (2. mum)",
      desc: "3 mum. C1 kapanış ↔ C3 açılış uyumsuzluğu. Yüksek olasılık için 2 şart: SSMT + 2. mum PSP.",
      rules: ["Dizi: SSMT → PSP (uyumlu TF, random değil) → C3 open", "Premium/discount&apos;ta (hem zaman hem fiyat) oluşması önemli"],
    },
  ];

  return (
    <div className="space-y-4">
      <Callout variant="accent">
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          <strong style={{ color: "var(--color-accent)" }}>CIC = Crack in Correlation</strong> = korelasyon kırılması.
          NQ-ES-YM normalde birlikte hareket eder; biri bir şey yaparken öteki yapmazsa = crack.
          Crack&apos;ler <strong>manipülasyon (Judas) bölgelerinde</strong> oluşur.
        </p>
      </Callout>

      <div id="k2-cic-araclari" className="grid gap-3 sm:grid-cols-2" style={{ scrollMarginTop: 160 }}>
        {tools.map((t) => (
          <Card key={t.name}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-sm font-bold" style={{ color: "var(--color-text-primary)" }}>{t.name}</span>
                <span className="text-xs ml-2" style={{ color: "var(--color-text-muted)" }}>{t.full}</span>
              </div>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className="text-xs px-2 py-0.5 rounded"
                  style={{
                    background: t.rev.includes("Reversal") ? "rgba(239,68,68,0.12)" : t.rev.includes("Continuation") ? "rgba(52,201,126,0.12)" : "rgba(99,102,241,0.12)",
                    color: t.rev.includes("Reversal") ? "var(--color-danger)" : t.rev.includes("Continuation") ? "var(--color-success)" : "var(--color-accent)",
                  }}>{t.rev}</span>
              </div>
            </div>
            {t.prereq !== "—" && (
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                <strong>Ön şart:</strong> {t.prereq}
              </p>
            )}
            <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>{t.desc}</p>
            {t.rules.length > 0 && (
              <ul className="space-y-1">
                {t.rules.map((r, i) => (
                  <li key={i} className="text-xs flex gap-1.5" style={{ color: "var(--color-text-muted)" }}>
                    <span className="flex-shrink-0">·</span>{r}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>

      <Card id="k2-ozet-tablo" title="Özet Tablo">
        <Table
          headers={["Araç", "Neye bakar", "Rev/Cont", "Ön şart"]}
          rows={[
            ["SSMT",   "Fitil (çeyrek H/L)",         "Reversal (konfirme varsa)", "Önceki çeyrek H/L"],
            ["HSSMT",  "Gövde (body)",                "Reversal",                  "SSMT + gövde"],
            ["PSP",    "Mum rengi (swing&apos;de)",   "Reversal",                  "Narrative"],
            ["PRC",    "Mum rengi (swing dışı)",      "Continuation",              "—"],
            ["PG",     "Gap&apos;in varlığı",         "Güçlü/zayıf bulma",         "SSMT"],
            ["SMTF",   "Gap&apos;in doldurulması",    "Continuation",              "SSMT"],
            ["SD",     "Önceki mum H/L",              "Reversal",                  "Diğer konfirmeler (akümülede yok)"],
            ["O/C Div","C1 kapanış vs C3 açılış",     "Reversal",                  "SSMT + PSP"],
          ]}
        />
      </Card>

      <Callout variant="accent">
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-accent)" }}>3 Büyük Desen</p>
        <ul className="space-y-1.5">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>1. <strong>SSMT direktir</strong> — PG/SMTF/O-C ona bağımlı; PSP/SSMT karşılıklı konfirme.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>2. <strong>Rev/Cont sorusu araçta gizli:</strong> PSP/SD/SSMT → reversal; PRC/SMTF → continuation.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>3. <strong>Hiçbiri tek başına yön sinyali değil</strong> — hepsi narrative esasında.</li>
        </ul>
      </Callout>
    </div>
  );
}
