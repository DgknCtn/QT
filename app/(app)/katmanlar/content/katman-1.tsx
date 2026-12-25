import { Callout, Card, Table } from "./ui";

export function Katman1() {
  return (
    <div className="space-y-4">
      <Card id="k1-fraktal-ceyrek" title="1. Fraktal Çeyrek Yapısı">
        <Table
          headers={["Döngü", "Bölünme"]}
          rows={[
            ["Yıl", "4 × 3 ay"],
            ["Ay", "4 hafta (kısmi ilk hafta atla = distorsiyon)"],
            ["Hafta", "4 gün (Pzt–Per). Cuma ayrı fraktal."],
            ["Gün", "4 × 6 saat = 4 seans"],
            ["Seans", "4 × 90 dk"],
            ["90 dk", "4 × 22.5 dk (mikro)"],
          ]}
        />
      </Card>

      <Card id="k1-gunluk-dongu" title="Günlük Döngü — NY Saatleri">
        <Table
          headers={["Çeyrek", "Seans", "NY Saati"]}
          rows={[
            ["Q1", "Asya", "18:00 – 00:00"],
            ["Q2", "Londra (TDO)", "00:00 – 06:00"],
            ["Q3", "NY AM", "06:00 – 12:00"],
            ["Q4 ★", "NY PM", "12:00 – 18:00 ← asıl seans"],
          ]}
        />
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
          NY PM = günün <strong>Q4&apos;ü</strong> = X fazı (continuation/reversal). Karar/bitiş çeyreği.
        </p>
      </Card>

      <Card id="k1-true-opens" title="2. True Opens (TXO)">
        <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          <strong>Kural:</strong> Her döngünün Q2&apos;sinin açılış fiyatı = o döngünün True Open&apos;ı. <strong>Statik, değişmez.</strong>
        </p>
        <div className="flex gap-4 flex-wrap">
          <div className="text-xs px-3 py-2 rounded-lg" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "var(--color-text-secondary)" }}>
            Fiyat TXO <strong>üstünde</strong> → pahalı → <strong style={{ color: "var(--color-danger)" }}>SHORT</strong> ara
          </div>
          <div className="text-xs px-3 py-2 rounded-lg" style={{ background: "rgba(52,201,126,0.08)", border: "1px solid rgba(52,201,126,0.2)", color: "var(--color-text-secondary)" }}>
            Fiyat TXO <strong>altında</strong> → ucuz → <strong style={{ color: "var(--color-success)" }}>LONG</strong> ara
          </div>
        </div>
        <Table
          headers={["TXO", "NY Saati", "Açıklama"]}
          rows={[
            ["TDO", "00:00", "True Day Open"],
            ["TSO (AM)", "07:30", "NY AM True Session Open"],
            ["PM TSO ★", "13:30", "PM seansı asıl true open (benim seans)"],
            ["TWO", "Pzt 18:00", "True Week Open"],
          ]}
        />
      </Card>

      <Card id="k1-q1-fonksiyon" title="3. Q1'in Fonksiyonu">
        <div className="flex gap-3 flex-wrap">
          <div className="flex-1 min-w-[180px] rounded-lg p-3" style={{ background: "rgba(52,201,126,0.08)", border: "1px solid rgba(52,201,126,0.2)" }}>
            <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-success)" }}>✓ İstenen Senaryo</p>
            <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Q1 dar / akumüle → Q2&apos;de <strong>expansion</strong> bekle</p>
          </div>
          <div className="flex-1 min-w-[180px] rounded-lg p-3" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}>
            <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-warning)" }}>⚠ Dikkat</p>
            <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Q1 overextended → Q2&apos;de <strong>konsolidasyon</strong> bekle</p>
          </div>
        </div>
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Q1 ayrıca DFR&apos;ın çıktığı yerdir (Katman 3).</p>
      </Card>

      <Card id="k1-triad-amd" title="4. Triad + AMD(X) Fazları">
        <p className="text-xs mb-3" style={{ color: "var(--color-text-muted)" }}>
          <strong>Triad:</strong> NQ – ES – YM. Tüm CIC&apos;ler bu üçlü arasında okunur.
        </p>
        <Table
          headers={["Faz", "Anlam"]}
          rows={[
            ["A — Accumulation", "Döngünün oluşması için şart"],
            ["M — Manipulation", "Judas Swing — trader&apos;ı ters tarafta (offside) bırakan sahte hareket"],
            ["D — Distribution", "Gerçek hareket; trade edilmesi en kolay faz"],
            ["X — Rev/Cont", "Reversal veya Continuation (A ya da M olamaz)"],
          ]}
        />
        <div className="flex gap-3 flex-wrap mt-2">
          <div className="text-xs px-3 py-1.5 rounded" style={{ background: "var(--color-bg-surface)", color: "var(--color-text-muted)" }}>
            AMDX: Q1 akumüle → Q2 manip → Q3 dağıtım → Q4 X
          </div>
          <div className="text-xs px-3 py-1.5 rounded" style={{ background: "var(--color-bg-surface)", color: "var(--color-text-muted)" }}>
            X-AMD: Q1 X → Q2 akumüle → Q3 manip → Q4 dağıtım
          </div>
        </div>
      </Card>

      <Callout variant="accent">
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-accent)" }}>3 Çıpa — Akılda Kalması Gereken</p>
        <ul className="space-y-1.5">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>1. <strong>Q2 açılışı = True Open</strong> (her döngüde, statik).</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>2. <strong>Q1 akumüle → Q2 expansion</strong> (aradığımız senaryo).</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>3. <strong>M = Judas Swing</strong>, amacı seni offside bırakmak — crack&apos;ler bu yüzden M bölgesinde oluşur.</li>
        </ul>
      </Callout>
    </div>
  );
}
