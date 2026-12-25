import Link from "next/link";

export const metadata = { title: "Gizlilik · QT" };

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: "Ne saklanıyor",
    items: [
      "E-posta adresin, adın ve ayarların.",
      "Girdiğin hazırlıklar, günlük kayıtları, notlar ve yüklediğin ekran görüntüleri.",
      "İçe aktardığın borsa dosyalarındaki işlemler ve bu işlemlerin dosyadaki satırları. Borsa şifresi veya API anahtarı istenmez.",
    ],
  },
  {
    title: "Nerede duruyor, kim görebilir",
    items: [
      "Veritabanı, dosyalar ve giriş Supabase'de, site Vercel'de çalışır.",
      "Diğer kullanıcılar kayıtlarını göremez. Siteyi işleten kişi teknik olarak veritabanına erişebilir.",
      "Ekran görüntüleri herkese açık değildir; yalnızca sana, kısa süreli bağlantılarla gösterilir.",
      "Mentorship'e katılırsan mentorun e-postanı, adını ve hangi dersleri bitirdiğini görür; işlemlerini görmez.",
      "Hata kayıtlarında tutarlar ve notlar gizlenir.",
      "Verin satılmaz, reklam için kullanılmaz. Takvim sayfasındaki TradingView aracı ile ders videoları (YouTube, Vimeo) açıldığında o siteler kendi çerezlerini kullanabilir.",
    ],
  },
  {
    title: "Haklarına nasıl ulaşırsın",
    items: [
      "Ayarlar → Verilerim bölümünden her şeyi JSON veya CSV olarak indirebilirsin.",
      "Aynı yerden hesabını silebilirsin. Kayıtların, görsellerin ve giriş bilgin hemen silinir.",
      "Haftalık yedekler siteyi işleten kişinin bilgisayarında tutulur. Silinen veriler, son 12 yedek yenilenene kadar (yaklaşık üç ay) yedeklerde kalabilir.",
      "Soruların için seni davet eden kişiye yazabilirsin.",
    ],
  },
];

/** Open to everyone, so it can be read before signing in. */
export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-8 px-6 py-12" style={{ background: "var(--color-bg-base)" }}>
      <h1 className="text-xl font-semibold" style={{ color: "var(--color-text-primary)" }}>Gizlilik</h1>
      {SECTIONS.map((s) => (
        <section key={s.title} className="space-y-2">
          <h2 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>{s.title}</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm" style={{ color: "var(--color-text-secondary)" }}>
            {s.items.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>
      ))}
      <Link href="/settings" className="text-sm underline" style={{ color: "var(--color-accent)" }}>Ayarlara git</Link>
    </main>
  );
}
