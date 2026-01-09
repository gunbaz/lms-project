# LMS Desktop Application

Electron v28.x tabanlı, kapsamlı özelliklere sahip LMS (Learning Management System) masaüstü uygulaması.

## Özellikler

### 🖥️ Platform Desteği
- **Windows 10/11** (x64, ARM64)
- **macOS 11+** (Intel, Apple Silicon)
- Electron v28.x

### 🔒 Safe Exam Browser (SEB) Entegrasyonu
- Kiosk Modu (Tam ekran kilitleme)
- Browser Key doğrulaması
- URL filtreleme (İzinli/Yasaklı site listesi)
- Uygulama engelleme (App Block)
- Ekran görüntüsü engeli (Print Screen)
- Clipboard engeli (Kopyala/Yapıştır)
- Geliştirici araçları engeli (DevTools)
- SEB config dosyası oluşturma

### 📹 Proctoring (Gözetleme)
- Webcam kaydı
- Ekran kaydı
- Sürekli yüz tespiti
- Çoklu kişi uyarısı
- Fotoğraflı kimlik doğrulama
- Canlı gözetleme entegrasyonu

### 💾 Sistem Entegrasyonu
- Sistem Tepsisi (System Tray) desteği
- Arka planda çalışma
- Yerel dosya sistemi okuma/yazma
- İndirme Yöneticisi (Download Manager)
- Çevrimdışı senkronizasyon

### 🔄 Otomatik Güncelleme
- Electron-updater entegrasyonu
- Otomatik güncelleme kontrolü
- Arka plan indirme
- Kullanıcı bildirimleri

### ⚡ Performans
- Sayfa yükleme: < 2 saniye hedefi
- API yanıt süresi: < 200ms hedefi
- Optimize edilmiş render süreci

## Kurulum

### Gereksinimler
- Node.js 18+ 
- npm veya yarn

### Adımlar

1. **Bağımlılıkları yükle:**
```bash
cd lms-desktop
npm install
```

2. **Geliştirme modunda çalıştır:**
```bash
npm run dev
```

3. **Production build:**
```bash
# Windows için
npm run build:win

# macOS için
npm run build:mac

# Tüm platformlar için
npm run build:all
```

## Yapılandırma

### API URL
Varsayılan API URL: `http://localhost:3000/api`

Değiştirmek için:
- `.env` dosyası oluşturun: `API_BASE_URL=http://your-api-url/api`
- Veya `main.js` içinde `APP_CONFIG.API_BASE_URL` değerini değiştirin

### Code Signing

#### Windows
1. `scripts/sign.js` dosyasını düzenleyin
2. Sertifika bilgilerinizi ekleyin
3. `package.json` içinde `win.sign` yapılandırmasını kontrol edin

#### macOS
1. Apple Developer hesabınızdan sertifika alın
2. `assets/entitlements.mac.plist` dosyasını düzenleyin
3. `package.json` içinde `mac` yapılandırmasını kontrol edin

## Kullanım

### Sınav Modu (SEB)

Sınav modu, Safe Exam Browser benzeri güvenlik önlemleri sağlar:

1. **Sınav başlatıldığında:**
   - Otomatik olarak Kiosk moduna geçer
   - Tüm güvenlik önlemleri aktifleşir
   - Proctoring başlar (etkinse)

2. **Güvenlik önlemleri:**
   - Print Screen engellendi
   - Clipboard işlemleri engellendi
   - DevTools erişimi engellendi
   - Uygulama değiştirme engellendi
   - URL filtreleme aktif

3. **Sınav tamamlandığında:**
   - Normal moda döner
   - Güvenlik önlemleri kaldırılır
   - Kayıtlar sunucuya yüklenir

### Proctoring

Proctoring özelliği sınav sırasında:
- Webcam kaydı yapar
- Ekran kaydı yapar (opsiyonel)
- Yüz tespiti yapar
- İhlalleri kaydeder

### Çevrimdışı Mod

Uygulama çevrimdışı modda:
- Yerel önbellekten içerik gösterir
- İşlemleri senkronizasyon kuyruğuna ekler
- İnternet bağlantısı geldiğinde otomatik senkronize eder

## Geliştirme

### Proje Yapısı

```
lms-desktop/
├── main.js                 # Electron ana süreç
├── preload.js              # Preload script (güvenlik)
├── package.json
├── renderer/               # React uygulaması
│   ├── src/
│   │   ├── components/    # React bileşenleri
│   │   ├── pages/          # Sayfalar
│   │   ├── services/       # API ve servisler
│   │   ├── utils/          # Yardımcı fonksiyonlar
│   │   └── context/        # React Context
│   └── index.html
└── assets/                 # İkonlar ve kaynaklar
```

### Önemli Dosyalar

- `main.js`: Electron ana süreç, pencere yönetimi, IPC handlers
- `preload.js`: Güvenlik önlemleri, context bridge
- `renderer/src/services/api.js`: API servis katmanı
- `renderer/src/services/proctoringService.js`: Proctoring servisi
- `renderer/src/services/offlineSyncService.js`: Çevrimdışı senkronizasyon
- `renderer/src/utils/sebUtils.js`: SEB yardımcı fonksiyonları

## Güvenlik

### Güvenlik Önlemleri

1. **Context Isolation**: Aktif (preload.js kullanılıyor)
2. **Node Integration**: Kapalı
3. **Web Security**: Aktif
4. **Certificate Errors**: Sadece development'ta izin verilir

### Sınav Güvenliği

- Print Screen engellendi
- Clipboard engellendi
- DevTools engellendi
- Uygulama değiştirme engellendi
- URL filtreleme aktif
- Browser Key doğrulaması

## Sorun Giderme

### Uygulama başlamıyor
- Node.js versiyonunu kontrol edin (18+)
- `node_modules` klasörünü silip `npm install` çalıştırın

### API bağlantı hatası
- Backend servisinin çalıştığından emin olun
- API URL'ini kontrol edin
- Firewall ayarlarını kontrol edin

### Proctoring çalışmıyor
- Webcam izinlerini kontrol edin
- Tarayıcı konsolunda hataları kontrol edin
- face-api.js modellerinin yüklendiğinden emin olun

## Lisans

MIT

## Destek

Sorularınız için issue açabilir veya dokümantasyona bakabilirsiniz.

