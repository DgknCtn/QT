/**
 * Broker kaynak kaydı.
 *
 * `BrokerTrade.source` serbest bir string; hangi değerlerin ne anlama geldiği
 * tek yerde burada tanımlı. Yeni bir borsa eklerken buraya bir satır yazmak,
 * listeyi tüketen her yeri (İşlemler filtresi, yükleme, analiz) günceller.
 */

export type BrokerSource = "TRADOVATE" | "BINANCE_FUTURES" | "OKX";

export const BINANCE_SOURCE = "BINANCE_FUTURES" satisfies BrokerSource;
export const OKX_SOURCE = "OKX" satisfies BrokerSource;
export const TRADOVATE_SOURCE = "TRADOVATE" satisfies BrokerSource;

export type BrokerSourceInfo = {
  source: BrokerSource;
  /** Arayüzde görünen borsa adı. */
  label: string;
  /** İçe aktarma butonunun etiketi. */
  importLabel: string;
  /** Miktar kolonunun başlığı: vadelide kontrat, kriptoda coin adedi. */
  quantityLabel: string;
  /** Perp funding'i olan kaynaklar için ek kolon/KPI gösterilir. */
  hasFunding: boolean;
  /** CSV'nin nereden indirileceğini anlatan ipucu. */
  exportHint: string;
};

export const BROKER_SOURCES: Record<BrokerSource, BrokerSourceInfo> = {
  TRADOVATE: {
    source: "TRADOVATE",
    label: "Tradovate",
    importLabel: "Tradovate CSV İçe Aktar",
    quantityLabel: "Adet",
    hasFunding: false,
    exportHint: "Tradovate → Account Reports → Fills → Export CSV",
  },
  BINANCE_FUTURES: {
    source: "BINANCE_FUTURES",
    label: "Binance Futures",
    importLabel: "Binance CSV İçe Aktar",
    quantityLabel: "Adet",
    hasFunding: false,
    exportHint: "Binance → Orders & Trade History → Trade History → Export",
  },
  OKX: {
    source: "OKX",
    label: "OKX",
    importLabel: "OKX CSV İçe Aktar",
    quantityLabel: "Kontrat",
    hasFunding: true,
    exportHint: "OKX → Assets → Order Center → Trading History → Export",
  },
};

/** The registered source a URL names, if it names one. */
export function findSource(value: string | undefined): BrokerSourceInfo | undefined {
  return Object.values(BROKER_SOURCES).find((s) => s.source === value);
}

/** The list of positions, for one exchange or for all of them. */
export function tradeListHref(source?: BrokerSource, page = 1): string {
  const query = new URLSearchParams();
  if (source) query.set("source", source);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/trade-log?${query}` : "/trade-log";
}
