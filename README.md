# Vitax Medikal – Müşteri Takip Paneli

Hastalara satılan cihazları ve periyodik beslenme ürünlerini takip eden panel.
Telefondan ve bilgisayardan açılır, Android'e uygulama olarak kurulabilir.

## Neler yapıyor

- **Kullanıcı adı ve şifreyle giriş**
- **Hasta kaydı:** ad soyad, TC kimlik no (doğrulamalı), telefon, adres, hasta yakını (ad, TC, telefon, yakınlık), periyodik ürün, hastaya özel periyot, notlar
- **Hasta durumu:** aktif, yoğun bakımda (yatış tarihi ve hastane), pasif (vefat, cihazı bıraktı, diğer). Yoğun bakımdaki ve pasif hastalar hatırlatmalardan çıkar.
- **Cihazlar:** marka, model, seri numarası. Cihaz hastaya konsinye, emanet veya satış olarak verilir, iade alınır; her cihazın hasta geçmişi tutulur.
- **Tutanaklar:** evrakın sayfaları telefonla fotoğraflanır, panel bunları tek PDF yapıp saklar. Hazır PDF de yüklenebilir. Hasta ve cihazla ilişkilendirilir.
- **Satış kaydı:** ürün, adet, birim fiyat, toplam, tarih, ödeme durumu, ödeme yöntemi
- **Yenileme tarihi otomatik hesaplanır**, Bugün ekranında gecikmiş / bugün / yaklaşan hastalar ve 14 günlük şerit
- **WhatsApp hatırlatma:** şablondan hazır mesaj, hastaya veya yakınına tek dokunuşla
- **Raporlar:** ciro, aylık grafik, ürüne ve hastaya göre satışlar, pasif hastalar
- **Dışa aktarma:** tüm veriler tek Excel dosyasında (ayrı sayfalar) veya PDF olarak; hasta kartı PDF; tüm tutanaklar ZIP; tam yedek indirme / geri yükleme

---

## Kurulum (bir kerelik, yaklaşık 20 dakika, ücretsiz)

Panel iki ücretsiz servisle çalışır:

| Servis | Görevi |
|---|---|
| **GitHub Pages** | Paneli internette yayınlar: `https://KULLANICIADI.github.io/vitax-medikal/` |
| **Supabase** | Verileri saklar ve giriş şifresini korur (ücretsiz plan yeterli) |

### 1. Supabase: veritabanı

1. <https://supabase.com> adresinde ücretsiz hesap açın, **New project** deyin.
   - Name: `vitax-medikal`
   - Region: **Central EU (Frankfurt)** (Türkiye'ye en yakın)
   - Database password: güçlü bir şifre yazıp bir yere kaydedin.
2. Proje açılınca soldan **SQL Editor → New query**. Bu depodaki [`supabase/schema.sql`](supabase/schema.sql) dosyasının tamamını yapıştırıp **Run** deyin. "Success" görmelisiniz.
3. **Kayıt olmayı kapatın** (dışarıdan kimse hesap açamasın):
   **Authentication → Sign In / Providers → Email** altında **Allow new users to sign up** kapalı olsun.
   **Confirm email** seçeneğini de kapatın.
4. **Giriş kullanıcısını oluşturun:** **Authentication → Users → Add user → Create new user**
   - Email: `admin@vitaxmedikal.com` (girişte kullanıcı adı **admin** olur)
   - Password: panel şifresi
   - **Auto Confirm User** işaretli olsun.
   Başka kullanıcı isterseniz aynı şekilde `ahmet@vitaxmedikal.com` gibi ekleyin; kullanıcı adı `ahmet` olur.
   (Bu e-postalara hiçbir zaman mail gitmez; sadece kullanıcı adı olarak kullanılır.)
5. **Project Settings → API** sayfasından iki değeri kopyalayın:
   - **Project URL**
   - **anon public** anahtarı
6. [`js/config.js`](js/config.js) dosyasını açıp bu iki değeri yapıştırın:
   ```js
   SUPABASE_URL: "https://xxxxxxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJhbGciOi...",
   ```
   Bu anahtarın sayfada görünmesi normaldir; veriler giriş yapılmadan okunamaz (veritabanında satır düzeyinde güvenlik açık).

> **Not:** Supabase ücretsiz planında proje **7 gün hiç kullanılmazsa duraklatılır**. Panel her gün kullanılacağı için sorun olmaz; duraklarsa Supabase panelinden tek tıkla yeniden başlatılır, veriler silinmez.

### 2. GitHub: paneli yayınlama

1. <https://github.com> adresinde hesap açın (yoksa).
2. Sağ üstte **+ → New repository**:
   - Repository name: `vitax-medikal`
   - **Public** seçin (ücretsiz GitHub Pages için gerekli; kod herkese açık olur ama **müşteri verileri kodda değil Supabase'de**, onlar görünmez).
   - **Create repository**.
3. Dosyaları yükleyin. İki yol var:
   - **Kolay yol:** açılan sayfada **uploading an existing file** bağlantısına tıklayın, bu klasördeki tüm dosya ve klasörleri sürükleyip bırakın, **Commit changes** deyin.
   - **Git ile:** bu klasörde
     ```
     git remote add origin https://github.com/KULLANICIADI/vitax-medikal.git
     git push -u origin main
     ```
4. Depoda **Settings → Pages**: Source **Deploy from a branch**, Branch **main**, klasör **/ (root)**, **Save**.
5. 1–2 dakika sonra panel şu adreste açılır:
   `https://KULLANICIADI.github.io/vitax-medikal/`

### 3. İlk kullanım

1. Adrese girin, `admin` ve şifrenizle giriş yapın.
2. **Ürünler** sayfasında sattığınız cihazları ve beslenme ürünlerini ekleyin. Beslenme ürünlerinde **"1 adet kaç gün yetiyor"** alanını mutlaka doldurun; hatırlatma tarihi buradan hesaplanır.
3. **Ayarlar**'da firma telefonunu ve kaç gün önceden hatırlatılacağını girin, mesaj şablonlarını kendi dilinize göre düzenleyin.
4. Müşterileri ekleyip satışlarını girin. Bundan sonra her sabah **Bugün** ekranına bakmanız yeterli.

---

## Telefona uygulama olarak kurma (Android)

**En kolay yol (önerilen):** Telefonda Chrome ile panel adresini açın → sağ üstteki **⋮** menü → **Uygulamayı yükle** (veya **Ana ekrana ekle**).
Ana ekranda Vitax simgesi çıkar; adres çubuğu olmadan, normal bir uygulama gibi tam ekran açılır. Panel güncellendiğinde uygulama kendiliğinden güncellenir.

**APK dosyası isterseniz:** <https://www.pwabuilder.com> adresine panel adresini yazın → **Package for stores → Android → Generate**. İndirilen zip içindeki `.apk` dosyası telefona kurulabilir (telefonda "bilinmeyen kaynaklardan yüklemeye izin ver" onayı istenir). Bu APK da aynı paneli açar; yukarıdaki yöntemle arasında kullanım farkı yoktur, sadece Play Store dışı bir kurulum dosyası olur.

## Ücretsiz alan adı hakkında

GitHub'ın verdiği `KULLANICIADI.github.io/vitax-medikal` adresi ücretsiz ve kalıcıdır; ek bir şey yapmaya gerek yok.
İleride `panel.vitaxmedikal.com` gibi kendi alan adınızı isterseniz (yıllık birkaç yüz TL), GitHub **Settings → Pages → Custom domain** kısmından bağlanır. Eskiden ücretsiz verilen `.tk / .ml` gibi alan adları artık güvenilir değil, önermiyoruz.

## Güvenlik ve KVKK

- Hasta bilgileri **özel nitelikli kişisel veri** sayılır. Şifreyi kimseyle paylaşmayın, ortak kullanılan bilgisayarlarda işiniz bitince **Çıkış yap**'a basın.
- Panelin şifresini **Ayarlar → Hesap** kısmından değiştirebilirsiniz.
- Supabase projesinin bölgesi AB (Frankfurt) seçildiğinde veriler Avrupa'da saklanır. Müşterilerden açık rıza almanız ve aydınlatma metni vermeniz yasal yükümlülüktür; bunun için bir avukata/KVKK danışmanına danışın.
- **Ayarlar → Yedekleme**'den ayda bir yedek indirip güvenli bir yerde saklayın.

## Denemek için

`js/config.js` boşken panel **deneme modunda** açılır (kullanıcı adı `demo`, şifre `demo`). Örnek verilerle gelir, veriler sadece o tarayıcıda tutulur. Supabase bilgileri girilince deneme modu kendiliğinden kapanır.

Bilgisayarda denemek için klasörde:
```
python -m http.server 8000
```
sonra tarayıcıda `http://localhost:8000`.

## Dosyalar

```
index.html               Sayfa iskeleti
css/style.css            Görünüm
js/config.js             Supabase bağlantı bilgileri (doldurulacak)
js/db.js                 Veri katmanı (Supabase / deneme modu)
js/app.js                Panelin tamamı
sw.js, manifest.webmanifest, icons/   Uygulama olarak kurulum
js/cihazlar.js           Cihazlar ve konsinye / emanet
js/tutanaklar.js         Tutanaklar (fotoğraftan PDF)
js/disaktar.js           Excel ve PDF dışa aktarma
supabase/schema.sql      Veritabanı tabloları, dosya alanı ve güvenlik kuralları
.github/workflows/       Veritabanını uyanık tutan otomatik görev
```
