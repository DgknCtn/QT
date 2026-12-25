import { Info } from "lucide-react";
import { Callout, Card } from "./ui";

export function MasterOzet() {
  return (
    <div className="space-y-4">
      <Callout variant="accent">
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-accent)" }}>
          ZİNCİR — her şey buraya bağlanır
        </p>
        <p className="text-sm font-medium leading-relaxed" style={{ color: "var(--color-text-primary)" }}>
          Bias belirle → 8 soruyla narrative kur → DOL/POI seç → crack ile teyit et → TF alignment ile LTF&apos;ye in → entry/stop/TP
        </p>
      </Callout>

      <Card id="ozet-zincir-yeri" title="Katmanların Zincirdeki Yeri">
        <ul className="space-y-2">
          <li className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            <span className="font-semibold" style={{ color: "var(--color-text-primary)" }}>K1 + K2</span>
            {" "}→ &quot;crack nerede, hangi tip&quot; (teyit aşaması)
          </li>
          <li className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            <span className="font-semibold" style={{ color: "var(--color-text-primary)" }}>K3</span>
            {" "}→ &quot;hangi TF&apos;de konfirme, fiyat hangi alanda&quot; (konumlandırma)
          </li>
          <li className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            <span className="font-semibold" style={{ color: "var(--color-text-primary)" }}>K4</span>
            {" "}→ &quot;ne yapacağım&quot; (karar)
          </li>
          <li className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            <span className="font-semibold" style={{ color: "var(--color-text-primary)" }}>K5</span>
            {" "}→ &quot;ben ne zaman, neyle yapacağım&quot; (montaj)
          </li>
        </ul>
      </Card>

      <Card id="ozet-hizli-bakis" title="Katman Özeti — Hızlı Bakış">
        <div className="space-y-3">
          {[
            { k: "K1", title: "Temeller", desc: "Fraktal çeyrek · True Open (Q2 açılışı) · Q1 akumüle → Q2 expansion · AMD(X) fazları · NQ-ES-YM Triad" },
            { k: "K2", title: "CIC Ailesi", desc: "SSMT direktir → PG/SMTF/O-C ona bağımlı · Rev: SSMT/HSSMT/PSP/SD · Cont: PRC/SMTF · Hiçbiri tek başına sinyal değil" },
            { k: "K3", title: "Zaman & Alan", desc: "2 AYRI TF tablosu (QT ≠ MMxM) · DFR = Q1&apos;in T2+T3&apos;ü · Doubling B2B = aynı cycle, 2 Stage = farklı cycle" },
            { k: "K4", title: "Karar", desc: "Bias = yön · Narrative = bölge · 8 soru filtre · Crack yoksa reversal yok · Stop: crack&apos;in 1 tık dışı" },
            { k: "K5", title: "Montaj", desc: "AM = Q3 dağıtım (ana seans, TR 13:00–19:00) · PM = Q4 X fazı (ofis günleri) · ÖNCE AM&apos;i oturt" },
          ].map(({ k, title, desc }) => (
            <div key={k} className="flex gap-3">
              <span className="flex-shrink-0 text-xs font-bold px-2 py-0.5 rounded h-fit"
                style={{ background: "rgba(99,102,241,0.12)", color: "var(--color-accent)" }}>{k}</span>
              <div>
                <p className="text-xs font-semibold mb-0.5" style={{ color: "var(--color-text-primary)" }}>{title}</p>
                <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-muted)" }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Callout variant="success">
        <p className="text-xs font-semibold mb-1" style={{ color: "rgba(52,201,126,0.9)" }}>Montajın Tek Cümlesi</p>
        <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          TR 20:30&apos;da PM TSO&apos;da otur → Q3→Q4 Daily SSMT veya PM içi 90m SSMT ara → 4 adımlı süzgeçten geçir → 8 soruluk checklist&apos;le bias/narrative doğrula → US100/US500/US30 küçük lot → crack&apos;in 1 tık dışına stop, LGL/LGH&apos;ye ilk TP → 23:30&apos;da bırak.
        </p>
      </Callout>

      <Callout variant="warn">
        <div className="flex gap-2">
          <Info size={14} className="flex-shrink-0 mt-0.5" style={{ color: "var(--color-warning)" }} />
          <p className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
            Bu sistem strateji sorununu çözer, execution sorununu çözmez. Asıl iş: bu zinciri her seans AYNI disiplinle uygulamak.
            İzlenen metrik &quot;kaç işlem&quot; değil → <strong>8 soruyu geçen setup kalitesi + bias/narrative isabeti.</strong>
          </p>
        </div>
      </Callout>
    </div>
  );
}
