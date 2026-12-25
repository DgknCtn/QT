# QT Workspace

Quarterly Theory ile işlem yapan bir trader'ın **hazırlık → işlem → değerlendirme**
döngüsünü tek yerde tutan uygulama. Ürünün çekirdeği bu döngü; eğitim, ekonomik
takvim, araştırma arşivi ve mentorluk bölümleri ona hizmet eder.

## Ana kullanıcı akışı

```
Daily Prep (10 adım, GO/NO-GO kararı)
      ↓
İşleme gir → broker CSV'sini içe aktar (Trade Log)
      ↓
Broker pozisyonunu journal kaydına bağla   ← planla gerçeği burada buluşur
      ↓
Analytics / Weekly Review
```

Zincirin kritik halkası **eşleştirme**: `BrokerTrade.tradeId`. Plan (`Trade` —
setup, seans, GO kararı, süreç notu) ile gerçek sonuç (`BrokerTrade` — borsadan
gelen P&L) ancak bu bağla birlikte okunabilir.

## Kurulum

```bash
npm install          # postinstall prisma generate çalıştırır
npm run dev          # http://localhost:3000
```

### Ortam değişkenleri

`.env` dosyası (repoda yok, git'e de girmemeli):

| Değişken | Ne işe yarar |
| --- | --- |
| `DATABASE_URL` | Postgres bağlantısı (Supabase pooler). Prisma runtime bunu kullanır. |
| `DIRECT_URL` | Havuzsuz doğrudan bağlantı. Şema işlemleri (`migrate`) bunu kullanır. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase proje URL'i. Tarayıcıya gider. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon anahtarı. Tarayıcıya gider. |
| `SUPABASE_SERVICE_ROLE_KEY` | Sunucu tarafı yönetim işlemleri. **Asla** istemciye sızmamalı. |
| `ALERT_WEBHOOK_URL` | İsteğe bağlı. Sunucu hatalarının kısa özeti bu Discord/Slack webhook'una gider; tutar ve not içermez. |

### Veritabanı

Şema `prisma/schema.prisma`, değişiklikleri `prisma/migrations` altında sırayla
durur. `prisma db push` kullanma: geçmişe yazmaz, CI şema ile migration'ların
ayrıştığını görünce hata verir.

```bash
npx prisma migrate deploy   # bekleyen migration'ları uygula
npx prisma migrate status   # neyin uygulandığını göster
```

Yeni bir değişiklik için `schema.prisma` düzenlenir, SQL'i üretilir ve okunur:

```bash
npx prisma migrate diff --from-migrations prisma/migrations \
  --to-schema-datamodel prisma/schema.prisma --shadow-database-url "$SHADOW_URL" --script
```

`SHADOW_URL` boş, geçici bir Postgres olmalı; üretim adresi **asla** verilmez.
Yeni tablo ekleyen migration, o tabloda RLS'i de açmalıdır.

Üretimde sıra: yedek al, SQL'i gözden geçir, `migrate deploy`, sonra yeni kodu yayınla.

## İçe aktarma (CSV)

Üç broker desteklenir, her biri ayrı parser:

| Kaynak | Dosya | Notlar |
| --- | --- | --- |
| Tradovate | `app/(app)/trade-log/parse-tradovate.ts` | P&L vermez; kullanıcıdan beklenir (`needsManualPnl`). |
| Binance Futures | `app/(app)/trade-log/parse-binance-futures.ts` | Saat dilimi taşımaz, dosya adından tahmin edilir. Funding yok. |
| OKX | `app/(app)/trade-log/parse-okx.ts` | Saat dilimini dosyanın içine yazar. |

Akış: `parseImportFile` (önizleme, hiçbir şey kaydedilmez) → kullanıcı onayı →
`commitImport`. Tekrar import'ta aynı pozisyonun aynı anahtarı alması
`externalRef` ile garanti edilir (`@@unique([userId, externalRef])`).

**Veri kalitesi:** dönüştürülemeyen komisyon (ör. BNB ile ödenmiş fee) net
P&L'den düşülmez; satır `costDataIncomplete` ile işaretlenir ve arayüzde `~`
rozetiyle gösterilir. "Sonuç kesin" ile "sonuç yaklaşık" ayrı tutulur.

## Mimarideki tek-kaynak modülleri

Aynı iş kuralının iki yerde yaşaması bu projede somut hatalar üretmişti; şu
kurallar tek dosyada tanımlıdır ve hem istemci hem sunucu aynısını çalıştırır:

| Modül | Sorumluluk |
| --- | --- |
| `lib/prep/go-rules.ts` | GO/NO-GO hard block'ları. Sunucu kaydetmeden önce yeniden doğrular. |
| `lib/units/instruments.ts` | Enstrüman birim modeli ve pozisyon büyüklüğü (futures kontratı / forex lotu / coin). |
| `lib/money.ts` | Para biçimlendirme. Negatif değer **her zaman** eksi işaretiyle. |
| `lib/time/trading-day.ts` | Gün sınırları. Piyasa günü (ET) ≠ sunucunun günü ≠ kullanıcının günü. |
| `lib/auth/assert-owns.ts` | İlişki kurulmadan önce bağlı kaydın sahipliği. |
| `lib/journal/process-score.ts` | Süreç puanı; form doluluğu ile kural uyumu ayrı ölçülür. |
| `lib/data-quality.ts` | "veri yok" / "veri bayat" / "veri alınamadı" ayrımı. |
| `lib/broker/match.ts` | Broker–journal eşleştirme önerileri (öneri; bağlama kararı kullanıcının). |

## Doğrulama

```bash
npm run test         # vitest
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run build
npm run test:e2e     # Playwright, yerel veritabanı ve sahte Supabase ile
```

## İşletim

**Yedek.** `npm run backup -- --drill` bütün tabloları ve ekran görüntülerini
`~/QT-backups/auto` altına kopyalar, sonra bellekteki boş bir Postgres'e geri
yükleyip birebir aynı olduğunu doğrular. `npm run backup:schedule` bunu her
pazar 12:00'ye kurar, `npm run backup:schedule -- --off` kapatır. Son 12 yedek
tutulur.

**İzleme.** Sunucu hataları tek satır JSON olarak Vercel loglarına yazılır;
tutar, not ve sorgu metni maskelenir. `/api/health` veritabanına erişimi söyler
ve GitHub Actions tarafından iki saatte bir yoklanır.

**Hâlâ eksik:** ayrı bir staging Supabase projesi. Tarayıcı testleri yerelde ve
CI'da kendi veritabanını kurduğu için üretime dokunmaz.
