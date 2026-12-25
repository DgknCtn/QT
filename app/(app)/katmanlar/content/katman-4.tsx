import { useMemo } from "react";
import { CheckCircle2, Circle, RotateCcw } from "lucide-react";
import { useStoredValue, writeStoredValue } from "@/lib/use-stored-value";
import { Callout, Card, SectionTitle } from "./ui";

const CHECKLIST_QUESTIONS = [
  "Haftanın hangi günü + dün ne yaptı? (Dün akumüle → bugün expansion/volatil)",
  "TDO altında mı üstünde mi, fiyat nasıldı? (İstenen: TDO&apos;dan tepki, etrafında akumüle değil)",
  "Fiyat HTF hedefini tamamladı mı? (Hedef = PXL/PXH. Hedefe gelmeden ters işlem arama)",
  "En son CIC benim bias&apos;ım yönünde mi oldu?",
  "En son CIC sonrası market neler yaptı?",
  "Fiyat önceki range&apos;in 0.5 altında mı üstünde mi? (0.5 üstü short, altı long)",
  "Time-based POI var mı çevrede? (TXO, 9:30, 10:00, 8:30 haber)",
  "Price-based POI var mı çevrede? (PXH/PXL çevresinde crack)",
];

const CHECKLIST_KEY = "katmanlar-checklist";

export function Katman4() {
  // localStorage is the source of truth, so there is no read-on-mount effect.
  const raw = useStoredValue(CHECKLIST_KEY, "[]");
  const checked = useMemo<boolean[]>(() => {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === 8) return arr.map(Boolean);
    } catch {
      // yoksay — bozuk/erişilemez storage
    }
    return Array(8).fill(false);
  }, [raw]);

  const writeChecked = (next: boolean[]) => {
    writeStoredValue(CHECKLIST_KEY, JSON.stringify(next));
  };

  const allPassed = checked.every(Boolean);
  const passedCount = checked.filter(Boolean).length;

  return (
    <div className="space-y-4">
      <Card id="k4-bias-narrative" title="Bias vs Narrative">
        <div className="flex gap-3 flex-wrap">
          <div className="flex-1 min-w-[140px] rounded-lg p-3" style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}>
            <p className="text-xs font-bold mb-1" style={{ color: "var(--color-accent)" }}>BIAS = Yön</p>
            <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Marketin gideceği yön (long/short). &quot;Nereye?&quot;</p>
          </div>
          <div className="flex-1 min-w-[140px] rounded-lg p-3" style={{ background: "rgba(52,201,126,0.08)", border: "1px solid rgba(52,201,126,0.2)" }}>
            <p className="text-xs font-bold mb-1" style={{ color: "var(--color-success)" }}>NARRATIVE = Bölge</p>
            <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>O yönde işlem kuracağın bölgeler. &quot;Nerelerden?&quot;</p>
          </div>
        </div>
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Önce yön, sonra o yön içindeki giriş noktaları. İki ayrı katman.</p>
      </Card>

      <Card id="k4-bias-belirleme" title="Bias Belirleme — İki Ayak">
        <SectionTitle>QT Ayağı</SectionTitle>
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          Previous X H/L&apos;lerde oluşan cracklar, market structure&apos;ı destekleyen yönde.
          Previous X = Ay/Hafta/Gün/6H/4H/1H/90m/30m/15m/5m H/L. <strong>Random yerlerde DEĞİL.</strong>
        </p>
        <SectionTitle>MMxM + Po3 Ayağı</SectionTitle>
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          HTF MMxM&apos;in aşaması + fiyatın Weekly/Daily Po3&apos;e göre yeri.
          <strong> HTF cracklar haftalık bazda economic calendar&apos;la desteklenmek ZORUNDA.</strong>
        </p>
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
          Cuma çok haber = volatil. Salı az haber = akumüle. Habersiz Pazartesi → genelde haftalık accumulation.
        </p>
      </Card>

      <Card id="k4-mmxm" title="MMxM — Market Maker X Model">
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          Her model <strong>accumulation</strong> ile başlar. Satış tarafı (sol) / Alış tarafı (sağ), ortada <strong>SMR (Smart Money Reversal)</strong>.
        </p>
        <Callout variant="warn">
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            SMR önemli zaman dilimine denk gelmeli: <strong>9:30 / 10:00 / 12:00 / 13:30</strong>. Random değil. HTF Po3 konfirme etmeli.
          </p>
        </Callout>
      </Card>

      {/* 8 SORU CHECKLİST */}
      <Card id="k4-checklist" title="8 Soruluk Narrative Checklist">
        <p className="text-xs mb-3" style={{ color: "var(--color-text-muted)" }}>
          İşleme girmeden önce sırayla sor. Her soru bir filtre — &quot;crack gördüm gireyim&quot; dürtüsünü keser.
        </p>

        {allPassed && (
          <Callout variant="success">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} style={{ color: "var(--color-success)" }} />
              <p className="text-sm font-semibold" style={{ color: "var(--color-success)" }}>
                Tüm filtreyi geçtin — işleme girebilirsin.
              </p>
            </div>
          </Callout>
        )}

        <div className="space-y-2">
          {CHECKLIST_QUESTIONS.map((q, i) => (
            <button
              key={i}
              onClick={() => writeChecked(checked.map((v, idx) => (idx === i ? !v : v)))}
              className="w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-left transition-colors"
              style={{
                background: checked[i] ? "rgba(52,201,126,0.08)" : "var(--color-bg-surface)",
                border: `1px solid ${checked[i] ? "rgba(52,201,126,0.3)" : "var(--color-bg-border)"}`,
              }}
            >
              {checked[i]
                ? <CheckCircle2 size={15} className="flex-shrink-0 mt-0.5" style={{ color: "var(--color-success)" }} />
                : <Circle size={15} className="flex-shrink-0 mt-0.5" style={{ color: "var(--color-text-muted)" }} />
              }
              <span className="text-xs leading-relaxed" style={{ color: checked[i] ? "var(--color-text-primary)" : "var(--color-text-secondary)" }}>
                <strong>{i + 1}.</strong> {q}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            {passedCount}/8 soru geçildi
          </span>
          <button
            onClick={() => writeChecked(Array(8).fill(false))}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors"
            style={{ color: "var(--color-text-muted)", background: "var(--color-bg-surface)", border: "1px solid var(--color-bg-border)" }}
          >
            <RotateCcw size={12} /> Sıfırla
          </button>
        </div>
      </Card>

      <Card id="k4-dol-poi" title="DOL / POI — Nereye Bakacaksın">
        <Callout variant="warn">
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            Belirli previous H/L&apos;ler DIŞINDA hiçbir H/L seni ilgilendirmez. Dışı = engineering liquidity = stop yeri.
          </p>
        </Callout>
        <SectionTitle>Price-based POI</SectionTitle>
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          Previous Quarter / Month / Week / Day / 6H / 4H / 1H / 90m / 22.5m / 15m / 5m H/L.
          Day ve üstü → HTF/reversal. 22.5m/15m/5m → continuation.
        </p>
        <SectionTitle>Time-based POI (TOI)</SectionTitle>
        <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
          True Opens · NWOG · NDOG · 8:30 Data H/L · 10:00 kuralı. Reversal bölgeleri = PXH/PXL&apos;ler.
        </p>
      </Card>

      <Card id="k4-entry-stop-tp" title="Entry / Stop / TP">
        <SectionTitle>Reversal Şartı — Üstün Kural</SectionTitle>
        <Callout variant="warn">
          <p className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
            Market reversal yapıyorsa CRACK vermeli. <strong>Crack yoksa reversal yok</strong> — cracksiz pullback %99 engineering (fake).
          </p>
        </Callout>

        <SectionTitle>Entry</SectionTitle>
        <div className="space-y-1.5">
          <div className="text-xs px-3 py-2 rounded-lg" style={{ background: "var(--color-bg-surface)", border: "1px solid var(--color-bg-border)" }}>
            <span className="font-semibold" style={{ color: "var(--color-success)" }}>Safe:</span>
            <span style={{ color: "var(--color-text-secondary)" }}> LTF&apos;de CISD sonrası FVG/IFVG ile market emri</span>
          </div>
          <div className="text-xs px-3 py-2 rounded-lg" style={{ background: "var(--color-bg-surface)", border: "1px solid var(--color-bg-border)" }}>
            <span className="font-semibold" style={{ color: "var(--color-warning)" }}>Agresif:</span>
            <span style={{ color: "var(--color-text-secondary)" }}> PSP sonrası direkt market (yeni başlayan kullanmasın)</span>
          </div>
          <div className="text-xs px-3 py-2 rounded-lg" style={{ background: "var(--color-bg-surface)", border: "1px solid var(--color-bg-border)" }}>
            <span className="font-semibold" style={{ color: "var(--color-accent)" }}>PRC:</span>
            <span style={{ color: "var(--color-text-secondary)" }}> body kapanışı → PRC&apos;ye limit, stop PRC&apos;nin 1 tık dışı (dar stop = yüksek RR)</span>
          </div>
        </div>

        <SectionTitle>Stop</SectionTitle>
        <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          Crack ile korunan bölgenin <strong>1 tık dışı</strong> (swing&apos;e DEĞİL).
          Swing&apos;e atarsan fiyat HOD&apos;u almadan 1 HH daha (Turtle Soup) yapıp seni stop&apos;lar.
        </p>

        <SectionTitle>TP</SectionTitle>
        <ul className="space-y-1">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· İlk hedef = <strong>LGL/LGH</strong> (expansion öncesi son low/high). BSL/SSL alması önemli.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· Asıl hedef = HTF yapı (Original Consolidation, PDL/PDH).</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· Çok uzak hedef TP ihtimalini düşürür — günlük işlemde fazla uzatma.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· İlk hedef sonrası BE. Stop training ancak market swing&apos;de manipülasyon gösterince.</li>
        </ul>
      </Card>

      <Callout variant="accent">
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-accent)" }}>Tam Akış — 4 Katmanın Birleşimi</p>
        <p className="text-sm leading-relaxed font-medium" style={{ color: "var(--color-text-primary)" }}>
          Bias belirle (QT cracklar + MMxM/Po3) → 8 soruyla narrative kur → DOL/POI seç → crack ile teyit → TF alignment ile LTF&apos;ye in → entry/stop/TP
        </p>
      </Callout>

      <Callout variant="accent">
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-accent)" }}>Katman 4 Çıpaları</p>
        <ul className="space-y-1.5">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>1. Bias = yön, Narrative = bölge. Önce yön, sonra giriş noktaları.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>2. <strong>Crack yoksa reversal yok</strong> — cracksiz pullback fake.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>3. Stop her zaman crack&apos;in 1 tık dışı, swing&apos;e değil (Turtle Soup koruması).</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>4. 8 soru = girmeden önceki filtre. Hepsi geçmeden &quot;crack gördüm gireyim&quot; yok.</li>
        </ul>
      </Callout>
    </div>
  );
}
