/**
 * What the app calls the values it stores.
 *
 * The database keeps codes and the original English tag names; these are only
 * ever shown. Trading terms (GO, SSMT, bias, setup, stop) stay in English.
 */

type Labels = Readonly<Record<string, string>>;

export const SESSION_LABELS: Labels = { ASIA: "Asya", LONDON: "Londra", NY_AM: "NY AM", NY_PM: "NY PM" };
export const IMPACT_LABELS: Labels = { HIGH: "Yüksek", MEDIUM: "Orta", LOW: "Düşük" };
export const NEWS_TAG_LABELS: Labels = {
  IGNORE: "Önemsiz",
  WATCH: "İzle",
  HIGH_RISK: "Yüksek risk",
  NO_TRADE_WINDOW: "İşlem yok penceresi",
  DATA_HIGH_LOW_RELEVANT: "Data H/L önemli",
};
export const ACCOUNT_STATUS_LABELS: Labels = { ACTIVE: "Aktif", PASSED: "Geçti", FAILED: "Kaybedildi", REVIEW: "İncelemede" };
export const ANSWER_LABELS: Labels = { YES: "Evet", PARTIAL: "Kısmen", NO: "Hayır", UNSURE: "Emin değilim", WATCHING: "İzliyorum", NOT_APPLICABLE: "Geçerli değil" };

export const TAG_LABELS: Labels = {
  "Late entry": "Geç giriş",
  "Early entry": "Erken giriş",
  "No HTF narrative": "HTF narrative yok",
  "No SSMT": "SSMT yok",
  "Random SMT": "Rastgele SMT",
  "Wrong TF alignment": "Yanlış TF uyumu",
  "Ignored True Open": "True Open yok sayıldı",
  "Ignored DFR": "DFR yok sayıldı",
  "Bad stop": "Kötü stop",
  "TP not planned": "TP planlanmadı",
  "News ignored": "Haber yok sayıldı",
  "Oversized risk": "Fazla risk",
  "Revenge trade": "İntikam işlemi",
  "Entered chop": "Chop'ta giriş",
  "No confirmation": "Onay yok",
  "Exited early": "Erken çıkış",
  "Moved stop": "Stop taşındı",
  "Clean narrative": "Temiz narrative",
  "Correct TO context": "Doğru TO bağlamı",
  "Good patience": "Sabırlı bekleyiş",
  "High quality SSMT": "Kaliteli SSMT",
  "Strong confirmation": "Güçlü onay",
  "Good DFR target": "İyi DFR hedefi",
  "Good partial": "İyi kısmi kâr",
  "Protected capital": "Sermaye korundu",
  "Followed no-trade rule": "İşlem yok kuralına uyuldu",
  "Good BE management": "İyi BE yönetimi",
};

/** The label of a stored value. One without a label is shown as itself. */
export function labelOf(labels: Labels, value: string | null | undefined): string {
  if (!value) return "";
  return labels[value] ?? value.replace(/_/g, " ");
}
