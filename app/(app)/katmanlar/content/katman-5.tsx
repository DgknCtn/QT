import { Zap } from "lucide-react";
import { Callout, Card, Table } from "./ui";

export function Katman5() {
  return (
    <div className="space-y-4">
      <Card id="k5-calisma-duzeni" title="Çalışma Düzeni → Seans Ayrımı">
        <Table
          headers={["Gün Tipi", "Seans", "TR Saati", "Karakter"]}
          rows={[
            ["Evden (2 gün)", "NY AM — ANA SEANS ★", "13:00–19:00", "Tam odak, prime pencere"],
            ["Ofis (3 gün)",  "NY PM — ikincil",      "19:00–01:00 (aktif 20:30–23:30)", "İş çıkışı, sınırlı, cutoff 23:30"],
          ]}
        />
        <Callout variant="warn">
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            Tekrar sayısı: Evden sadece 2 gün → AM&apos;i haftada 2 kez canlı görürsün.
            Telafi: ofis günleri AM&apos;i <strong>replay&apos;de</strong> çalış. Hedef: 2 canlı + 3 replay = <strong>5 AM tekrarı/hafta.</strong>
          </p>
        </Callout>
      </Card>

      <Card id="k5-neden-am" title="Neden AM Ana Seans?">
        <ul className="space-y-2">
          <li className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            · AM = günün <strong>Q3&apos;ü = distribution</strong> fazı. &quot;Trade edilmesi en kolay faz&quot; — önceki çeyrekler trendi belirlemiş.
          </li>
          <li className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            · PM (Q4/X) continuation mı reversal mı belirsiz; AM &quot;yön belli, dağıtımı sür&quot; karakterinde.
          </li>
          <li className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            · Asıl crack araçları AM&apos;de CANLI: <strong>9:30 açılışı, 10:00 kuralı, NYAM DFR</strong> (en yüksek olasılıklı DFR).
          </li>
        </ul>
      </Card>

      <Card id="k5-ny-am-saatleri" title="NY AM Saatleri — Ana Seans (Yaz, TR)">
        <Table
          headers={["Olay", "NY", "TR", "Kullanım"]}
          rows={[
            ["AM TSO ★",      "07:30", "14:30", "Asıl true open. Üstü short, altı long. AKTİF izle."],
            ["9:30 açılışı",  "09:30", "16:30", "Kaos/manipülasyon penceresi."],
            ["10:00 kuralı",  "10:00", "17:00", "Yeni 4H mum, rebalance."],
            ["Q3→Q4 bitişi",  "12:00", "19:00", "Seans kapanışı. Cutoff baskısı yok."],
          ]}
        />
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Aktif blok: TR 14:30–19:00.</p>
      </Card>

      <Card id="k5-ny-pm-saatleri" title="NY PM Saatleri — İkincil (Yaz, TR)">
        <Table
          headers={["TXO", "NY", "TR", "Kullanım"]}
          rows={[
            ["PM TSO ★",  "13:30", "20:30", "PM asıl true open. PM Q2 açılışı."],
            ["TDO",       "00:00", "07:00", "8-soru #2 referansı."],
            ["TWO (Pzt)", "18:00", "01:00", "Haftalık bias arka planı."],
          ]}
        />
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Aktif blok: TR 20:30–23:30. Hard cutoff: 23:30.</p>
      </Card>

      <Card id="k5-cycles" title="Senin Cycle'ların">
        <div className="space-y-3">
          <div className="rounded-lg p-3" style={{ background: "var(--color-bg-surface)", border: "1px solid var(--color-bg-border)" }}>
            <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>Daily Cycle SSMT (6H çeyrekler) — Konfirme TF: 15m</p>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>AM&apos;de: Londra(Q2)→NY AM(Q3) geçişi. PM&apos;de: NY AM(Q3)→NY PM(Q4) geçişi.</p>
          </div>
          <div className="rounded-lg p-3" style={{ background: "var(--color-bg-surface)", border: "1px solid var(--color-bg-border)" }}>
            <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>90m Cycle SSMT (seans içi) — Konfirme TF: 5m</p>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>AM çeyrekleri: 06:00–07:30 / 07:30–09:00 / 09:00–10:30 / 10:30–12:00</p>
          </div>
          <div className="rounded-lg p-3" style={{ background: "var(--color-bg-surface)", border: "1px solid var(--color-bg-border)" }}>
            <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>NYAM DFR</p>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>AM&apos;de CANLI (kendi DFR&apos;ın). PM&apos;de previous/POI referansı.</p>
          </div>
        </div>
      </Card>

      <Card id="k5-enstruman-risk" title="Enstrüman / Risk (BEM Funding — CFD)">
        <Table
          headers={["CFD", "Futures Eşdeğeri", "Not"]}
          rows={[
            ["US30",  "YM (Dow Jones)",   "—"],
            ["US500", "ES (S&P 500)",     "—"],
            ["US100", "NQ (Nasdaq)",      "—"],
          ]}
        />
        <ul className="space-y-1.5 mt-2">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>· Micro futures (MNQ/MES/MYM) BEM&apos;de YOK. Pozisyon = <strong>lot/risk yüzdesiyle.</strong></li>
          <li className="text-xs" style={{ color: "var(--color-danger)" }}>· CFD spread: geç saat/düşük likiditede genişler, stop tetikler. Özellikle PM cutoff&apos;a yakın.</li>
        </ul>
      </Card>

      <Card id="k5-kis-uyarisi" title="Kış Uyarısı (Kasım Sonrası)">
        <Callout variant="warn">
          <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            ABD yaz saatinden çıkınca fark 8 saat → tüm NY saatleri TR&apos;de <strong>+1 saat</strong> kayar.
            AM TSO: 14:30 → <strong>15:30</strong>. 9:30 açılışı: 16:30 → <strong>17:30</strong>. PM entry: 20:30 → <strong>21:30.</strong>
            Takvime not düş.
          </p>
        </Callout>
      </Card>

      <Card id="k5-kritik-kural" title="En Kritik Kural — Önce Bir Seansı Oturt">
        <ul className="space-y-2">
          <li className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>· İlk haftalar <strong>iki seansı birden CANLI trade etme.</strong></li>
          <li className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>· <strong>AM&apos;i</strong> oturt (replay + küçük lot). PM&apos;i bu sürede sadece <strong>gözlemle.</strong></li>
          <li className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>· Metrik stabilize olunca (8 soruyu geçen setup kalitesi tutarlı) PM&apos;i canlıya ekle.</li>
          <li className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>· Tutarlılık çoğaltmakla değil, <strong>bir pencereyi mükemmelleştirmekle</strong> gelir.</li>
        </ul>
      </Card>

      <Callout variant="success">
        <div className="flex gap-2 items-start">
          <Zap size={14} className="flex-shrink-0 mt-0.5" style={{ color: "rgba(52,201,126,0.9)" }} />
          <div>
            <p className="text-xs font-semibold mb-1" style={{ color: "rgba(52,201,126,0.9)" }}>Montajın Tek Cümlesi</p>
            <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
              Evden günü TR 14:30&apos;da AM TSO&apos;da otur (ana seans) → Londra→AM Daily SSMT veya AM içi 90m SSMT ara → 9:30/10:00 + NYAM DFR canlı kullan → 8 soruluk checklist → US100/US500/US30 küçük lot, spread&apos;e dikkat → 19:00&apos;da bitir.
              Ofis günü aynısını PM&apos;de (TR 20:30, cutoff 23:30) + AM&apos;i replay&apos;de çalış.
            </p>
          </div>
        </div>
      </Callout>

      <Callout variant="accent">
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-accent)" }}>Katman 5 Çıpaları</p>
        <ul className="space-y-1.5">
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>1. AM = ana seans (Q3 dağıtım, en zengin); PM = ikincil (Q4 X fazı). Gün tipine göre ayrı.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>2. AM tek aktif TXO: 07:30 TSO (TR 14:30). 9:30 / 10:00 / NYAM DFR canlı.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>3. Tekrar az (2 canlı AM/hafta) → ofiste AM&apos;i replay&apos;de çalış.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>4. BEM = CFD; micro yok, risk lot ile; spread tehlikeli. Kasım&apos;da tüm saatler +1.</li>
          <li className="text-xs" style={{ color: "var(--color-text-secondary)" }}>5. ÖNCE AM&apos;i oturt, PM&apos;i gözlemle. İki seansı paralel canlı öğrenme.</li>
        </ul>
      </Callout>
    </div>
  );
}

// ─── Arama kutusu ──────────────────────────────────────────────────────────
