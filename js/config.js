// =====================================================================
//  Vitax Medikal – ayarlar
//  Supabase projenizi kurduktan sonra aşağıdaki iki değeri doldurun
//  (Supabase > Project Settings > API). Boş bırakılırsa panel
//  "deneme modunda" çalışır: veriler yalnızca o tarayıcıda saklanır.
// =====================================================================
window.VITAX_CONFIG = {
  SUPABASE_URL: "https://qvwgfctdtmbzhsxpnrqn.supabase.co",        // örn: "https://abcdefgh.supabase.co"
  SUPABASE_ANON_KEY: "sb_publishable_3UXOXI3J2aiNiy_HY4KwLg_F2tcYfqU",   // "anon public" anahtarı (bu anahtarın sayfada görünmesi normaldir)

  // Girişte yazılan kullanıcı adı bu alan adıyla e-postaya çevrilir:
  // "admin"  ->  "admin@vitaxmedikal.com"
  // Supabase'de kullanıcıyı bu e-posta ile oluşturun. E-posta gönderilmez.
  USERNAME_DOMAIN: "vitaxmedikal.com",
};
