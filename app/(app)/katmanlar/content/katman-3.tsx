import { AlertTriangle } from "lucide-react";
import { Callout, Card, Rule, SectionTitle, Table } from "./ui";

export function Katman3() {
  return (
    <div className="space-y-4">
      <Card id="k3-tf-alignment" title="TF Alignment — İki Ayrı Tablo">
        <Callout variant="warn">
          <div className="flex gap-2">
            <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" style={{ color: "var(--color-warning)" }} />
            <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
              QT TF uyumu ile MMxM TF uyumu <strong>iki AYRI tablo</strong>. MMxM için olan QT için geçerli DEĞİL.
            </p>
          </div>
        </Callout>

        <SectionTitle>Tablo 1 — QT (Cycle SSMT → Konfirme TF)</SectionTitle>
        <Table
          headers={["Cycle SSMT", "Konfirme TF"]}
          rows={[
            ["MC (Monthly = weekly mumlar arası)", "4H"],
            ["WC (Weekly = daily mumlar arası)",   "1H"],
            ["DC (Daily = 6H mumlar arası)",       "15m"],
            ["90m",                                 "5m"],
          ]}
        />

        <SectionTitle>Tablo 2 — MMxM (HTF PDA → LTF Entry)</SectionTitle>
        <Table
          headers={["HTF PDA", "LTF Entry"]}
          rows={[
            ["Daily", "1H"],
            ["4H",    "15m"],
            ["1H",    "5m"],
            ["15m",   "1m"],
          ]}
        />

        <SectionTitle>Birleştirme Örnekleri</SectionTitle>
        <div className="space-y-1.5">
          {[
            "4H PDA → 15m entry → 15m&apos;i konfirme eden QT = DC SSMT",
            "1H PDA → 5m entry → 5m&apos;i konfirme eden QT = 90m SSMT",
          ].map((ex, i) => (
            <p key={i} className="text-xs px-3 py-2 rounded" style={{ background: "var(--color-bg-surface)", color: "var(--color-text-secondary)" }}>
              → {ex}
            </p>
          ))}
        </div>

        <SectionTitle>3 Altın Kural</SectionTitle>
        <ul className="space-y-1.5">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· Grafiği ilk açınca <strong>1H altına asla inme</strong> (analiz monthly&apos;den başlar).</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· <strong>LTF yalnızca entry için</strong>, analiz için DEĞİL. HTF yapı/narrative belirler, LTF tetik.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· Büyük TF&apos;de CIC → uzun sürede konfirme. &quot;Previous Month High CIC&apos;ine 1m reversal&quot; = saçma.</li>
        </ul>
      </Card>

      <Card id="k3-dfr" title="DFR — Defining Range">
        <p className="text-xs leading-relaxed mb-3" style={{ color: "var(--color-text-secondary)" }}>
          Q1&apos;i üçe böl: T1 / T2 / T3. <strong>T1 önemsiz.</strong> DFR = <strong>T2 + T3</strong> (Q1&apos;in 2/3 ve 3/3&apos;ü). 0.5 noktası = POC.
        </p>

        <Table
          headers={["Cycle DFR", "Eşdeğeri", "Konfirme TF"]}
          rows={[
            ["Weekly DFR",       "Pazartesi T2-T3",  "1H"],
            ["Daily DFR (ADFR)", "Asya T2-T3",       "15m"],
            ["90m DFR (★)",      "NYAM DFR — en yüksek olasılıklı", "5m"],
          ]}
        />

        <SectionTitle>Kalite Şartı (kritik)</SectionTitle>
        <Callout variant="warn">
          <ul className="space-y-1">
            <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· DFR H/L aynı zamanda <strong>Q1&apos;in H/L&apos;si değilse → yüksek olasılıklı DEĞİL.</strong></li>
            <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· Q1&apos;in consolidation (akumüle) geçmesi gerekir, expansion değil.</li>
            <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· DFR projeksiyonuna <strong>ASLA limit emri atma</strong> (bölge, nokta değil).</li>
          </ul>
        </Callout>

        <SectionTitle>Kullanım Kuralları</SectionTitle>
        <ul className="space-y-1">
          {[
            "HTF bias + narrative&apos;e dayalı kullan; bölgede crack bekle",
            "Range içi = ideal continuation. Range dışı = ekstra riskli (daha çok reversal)",
            "DFR = QT&apos;nin en yüksek olasılıklı DOL&apos;ları → buralarda büyük kar alımı",
          ].map((r, i) => <Rule key={i}><span className="text-xs">· {r}</span></Rule>)}
        </ul>
      </Card>

      <Card id="k3-doubling-b2b" title="Doubling B2B Theory">
        <Callout variant="warn">
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            PO4&apos;teki &quot;Doubling Theory&quot;den FARKLI. B2B = Back to Back. SSMT ve DFR&apos;a odaklı.
          </p>
        </Callout>

        <SectionTitle>Model 1 — Doubling B2B SSMT</SectionTitle>
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          Fiyat Q1-Q2 arası SSMT, sonra Q2-Q3 arası da SSMT — <strong>aynı cycle&apos;ın çeyreklerinde.</strong> Hedef tamamlanmamış çünkü.
        </p>
        <ul className="space-y-1 mt-2">
          <li className="text-xs" style={{ color: "var(--color-text-muted)" }}>· <strong>2 Stage SSMT</strong> = farklı cycle&apos;lar. <strong>B2B</strong> = aynı cycle&apos;ın ardışık çeyrekleri.</li>
          <li className="text-xs" style={{ color: "var(--color-text-muted)" }}>· 3 asset de hedefini tamamlamamışsa reversal yok.</li>
          <li className="text-xs" style={{ color: "var(--color-text-muted)" }}>· Cycle içinde <strong>&gt;2 Doubling</strong> → reversal bekleme, orası <strong>LRL</strong> (Low Resistance Liquidity). Max 2.</li>
        </ul>

        <SectionTitle>Model 2 — Doubling B2B DFR</SectionTitle>
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          Daha az görülür ama SSMT&apos;lerden daha etkili olabilir. İki tarz: (1) DFR H/L&apos;lerinde SSMT, (2) DFR H/L&apos;sindeki SSMT&apos;nin farklı çeyreklerde olması (nadir, çok etkili).
        </p>
      </Card>

      <Callout variant="accent">
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-accent)" }}>Katman 3 Çıpaları</p>
        <ul className="space-y-1.5">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>1. <strong>İki TF tablosu ayrı:</strong> QT = konfirme, MMxM = entry. Birleştir: HTF PDA → LTF → korele cycle SSMT.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>2. <strong>DFR = Q1&apos;in T2+T3&apos;ü</strong>, ama H/L = Q1 H/L değilse geçersiz. Projeksiyona limit YOK.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>3. <strong>B2B aynı cycle, 2 Stage farklı cycle.</strong> Aynı cycle&apos;da &gt;2 Doubling = LRL, reversal değil.</li>
        </ul>
      </Callout>
    </div>
  );
}
