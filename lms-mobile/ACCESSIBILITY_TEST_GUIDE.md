# Erişilebilirlik Test Kılavuzu

Bu kılavuz, WCAG 2.1 AA standartlarına uyumluluğu test etmek için adım adım talimatlar içerir.

## 📱 Test Ortamı Hazırlığı

### iOS (VoiceOver)

1. **VoiceOver'ı Aktifleştir**
   - Ayarlar → Erişilebilirlik → VoiceOver → Açık
   - Veya: Ayarlar → Erişilebilirlik → Kısayollar → VoiceOver
   - Hızlı erişim: **Üç kez Home butonuna basın** (iPhone X öncesi) veya **Üç kez Side butonuna basın** (iPhone X ve sonrası)

2. **VoiceOver Kısayolları**
   - **Sağa kaydırma**: Sonraki elementi seç
   - **Sola kaydırma**: Önceki elementi seç
   - **Çift dokunma**: Seçili elementi aktifleştir
   - **Üç parmakla yukarı kaydırma**: Ekranın üstünü okur
   - **Üç parmakla aşağı kaydırma**: Ekranın altını okur

### Android (TalkBack)

1. **TalkBack'i Aktifleştir**
   - Ayarlar → Erişilebilirlik → TalkBack → Açık
   - Veya: Ayarlar → Erişilebilirlik → Kısayollar → TalkBack
   - Hızlı erişim: **İki parmakla aşağı kaydırma** (bazı cihazlarda)

2. **TalkBack Kısayolları**
   - **Sağa kaydırma**: Sonraki elementi seç
   - **Sola kaydırma**: Önceki elementi seç
   - **Çift dokunma**: Seçili elementi aktifleştir
   - **Yukarı-aşağı kaydırma**: Ekranı okur

---

## 🧪 Test Senaryoları

### Senaryo 1: Login Ekranı Testi

#### iOS (VoiceOver)

1. **Uygulamayı açın**
   - VoiceOver açıkken uygulamayı başlatın
   - İlk ekranda "Hoş Geldiniz" başlığını duymalısınız

2. **Ekranı keşfedin**
   - Sağa kaydırarak elementleri gezin
   - **Beklenen sıra:**
     - "Hoş Geldiniz" (header)
     - "Hesabınıza giriş yapın" (text)
     - [Biyometrik buton varsa] "Face ID ile Giriş" (button)
     - "E-posta" (textbox)
     - "Şifre" (textbox)
     - "Giriş Yap" (button)
     - "Hesabınız yok mu?" (text)
     - "Kayıt Ol" (link)

3. **Input alanlarını test edin**
   - "E-posta" textbox'ına çift dokunun
   - Klavye açılmalı
   - Email girin: `instructor@test.com`
   - "Şifre" textbox'ına geçin
   - Şifre girin: `123456`
   - VoiceOver her karakteri okumalı

4. **Butonları test edin**
   - "Giriş Yap" butonuna çift dokunun
   - Giriş işlemi başlamalı
   - Loading durumunda "busy" durumu bildirilmeli

**✅ Beklenen Sonuçlar:**
- Tüm elementler okunabilir
- Butonlar "button" olarak tanımlanır
- Inputlar "textbox" olarak tanımlanır
- Linkler "link" olarak tanımlanır
- Loading durumunda "busy" bildirilir

#### Android (TalkBack)

1. **Uygulamayı açın**
   - TalkBack açıkken uygulamayı başlatın
   - İlk ekranda "Hoş Geldiniz" başlığını duymalısınız

2. **Ekranı keşfedin**
   - Sağa kaydırarak elementleri gezin
   - Aynı sırayı iOS'taki gibi görmelisiniz

3. **Input alanlarını test edin**
   - "E-posta" textbox'ına çift dokunun
   - Klavye açılmalı
   - Email ve şifre girin

4. **Butonları test edin**
   - "Giriş Yap" butonuna çift dokunun
   - Giriş işlemi başlamalı

**✅ Beklenen Sonuçlar:**
- iOS ile aynı sonuçlar

---

### Senaryo 2: Register Ekranı Testi

#### Test Adımları

1. **Login ekranından Register'a geçin**
   - "Kayıt Ol" linkine çift dokunun
   - Register ekranı açılmalı

2. **Form elementlerini test edin**
   - **Beklenen sıra:**
     - "Kayıt Ol" (header)
     - "Yeni hesap oluşturun" (text)
     - "Ad Soyad" (textbox)
     - "E-posta" (textbox)
     - "Şifre" (textbox)
     - "Rol" (text)
     - "Öğrenci" (button, selected/unselected durumu)
     - "Eğitmen" (button, selected/unselected durumu)
     - "Kayıt Ol" (button)
     - "Zaten hesabınız var mı?" (text)
     - "Giriş Yap" (link)

3. **Rol seçimini test edin**
   - "Öğrenci" butonuna çift dokunun
   - "selected" durumu bildirilmeli
   - "Eğitmen" butonuna çift dokunun
   - "Öğrenci" unselected, "Eğitmen" selected olmalı

**✅ Beklenen Sonuçlar:**
- Tüm form elementleri okunabilir
- Rol butonları "selected" durumunu bildirir
- Linkler doğru şekilde tanımlanır

---

### Senaryo 3: Home Ekranları Testi

#### Instructor Home Screen

1. **Instructor olarak giriş yapın**
   - Email: `instructor@test.com`
   - Şifre: `123456`

2. **Ekranı keşfedin**
   - **Beklenen sıra:**
     - "Hoşgeldin" (header)
     - Kullanıcı adı (text)
     - "Toplam Ders: X" (summary)
     - "Toplam Sınav: X" (summary)
     - "Derslerim" (button)
     - "Yeni Ders Oluştur" (button)
     - "Optik Tara" (button)
     - "Ayarlar" (button)
     - "Çıkış Yap" (button)

3. **Menü butonlarını test edin**
   - Her butona çift dokunun
   - İlgili ekrana yönlendirilmelisiniz

**✅ Beklenen Sonuçlar:**
- İstatistik kartları "summary" olarak tanımlanır
- Tüm menü butonları erişilebilir
- Butonlar doğru ekranlara yönlendirir

#### Student Home Screen

1. **Student olarak giriş yapın**
   - Email: `student@test.com`
   - Şifre: `123456`

2. **Ekranı keşfedin**
   - **Beklenen sıra:**
     - "Hoşgeldin" (header)
     - Kullanıcı adı (text)
     - "Derslerim" (button)
     - "Sınavlarım" (button)
     - "Notlarım" (button)
     - "Profilim" (button)
     - "Ayarlar" (button)
     - "Çıkış Yap" (button)

**✅ Beklenen Sonuçlar:**
- Tüm menü butonları erişilebilir
- Butonlar doğru ekranlara yönlendirir

---

### Senaryo 4: Form Validasyonu Testi

#### Test Adımları

1. **Login ekranında boş form gönderin**
   - Email ve şifre boşken "Giriş Yap" butonuna çift dokunun
   - Hata mesajı görünmeli
   - VoiceOver/TalkBack hata mesajını okumalı

2. **Geçersiz email formatı test edin**
   - Email alanına "test" yazın
   - Şifre alanına geçin
   - Email alanı "invalid" durumunda olmalı

**✅ Beklenen Sonuçlar:**
- Hata mesajları "alert" olarak tanımlanır
- Input alanları "invalid" durumunu bildirir
- Hata mesajları okunabilir

---

### Senaryo 5: Loading Durumları Testi

#### Test Adımları

1. **Login butonuna basın**
   - Email ve şifre girin
   - "Giriş Yap" butonuna çift dokunun
   - Loading durumunda buton "busy" olarak bildirilmeli

2. **Form gönderimi sırasında**
   - Buton disabled olmalı
   - "busy" durumu bildirilmeli
   - Loading tamamlandığında normal duruma dönmeli

**✅ Beklenen Sonuçlar:**
- Loading durumunda "busy" bildirilir
- Disabled butonlar "disabled" durumunu bildirir

---

## 🔍 Otomatik Test Araçları

### iOS - Accessibility Inspector

1. **Xcode'u açın**
2. **Xcode → Open Developer Tool → Accessibility Inspector**
3. **Cihazı seçin**
4. **Uygulamayı başlatın**
5. **Elementleri inceleyin**
   - Her element için accessibility özelliklerini görün
   - Kontrast oranlarını kontrol edin
   - Touch target boyutlarını ölçün

### Android - Accessibility Scanner

1. **Google Play'den "Accessibility Scanner" indirin**
2. **Ayarlar → Erişilebilirlik → Accessibility Scanner → Açık**
3. **Uygulamayı açın**
4. **Scanner butonuna basın**
5. **Sorunları görüntüleyin**
   - Kontrast sorunları
   - Touch target boyutları
   - Eksik etiketler

---

## 📊 Test Kontrol Listesi

### Genel Kontroller

- [ ] Tüm butonlar okunabilir
- [ ] Tüm input alanları okunabilir
- [ ] Tüm linkler okunabilir
- [ ] Başlıklar "header" olarak tanımlanır
- [ ] Loading durumları "busy" olarak bildirilir
- [ ] Disabled elementler "disabled" olarak bildirilir
- [ ] Hata mesajları "alert" olarak tanımlanır
- [ ] Selected elementler "selected" durumunu bildirir

### Touch Target Kontrolleri

- [ ] Tüm butonlar minimum 44x44 points
- [ ] Input alanları minimum 48px yükseklik
- [ ] Menü öğeleri yeterli dokunma alanına sahip

### Kontrast Kontrolleri

- [ ] Light mode'da metin okunabilir
- [ ] Dark mode'da metin okunabilir
- [ ] Buton metinleri arka planla yeterli kontrasta sahip
- [ ] Hata mesajları görünür

### Navigasyon Kontrolleri

- [ ] Ekrandaki tüm elementlere erişilebilir
- [ ] Mantıklı bir sırada okunur
- [ ] Önemli bilgiler atlanmaz
- [ ] Form alanları doğru sırada

---

## 🐛 Yaygın Sorunlar ve Çözümler

### Sorun 1: Element okunmuyor

**Neden:** `accessible={false}` veya `accessibilityLabel` eksik

**Çözüm:**
```javascript
<Text
  accessible={true}
  accessibilityRole="text"
  accessibilityLabel="Metin içeriği"
>
  Metin içeriği
</Text>
```

### Sorun 2: Buton tıklanmıyor

**Neden:** Touch target çok küçük

**Çözüm:**
```javascript
<TouchableOpacity
  style={{ minHeight: 44, minWidth: 44 }}
  accessible={true}
  accessibilityRole="button"
>
```

### Sorun 3: Loading durumu bildirilmiyor

**Neden:** `accessibilityState` eksik

**Çözüm:**
```javascript
<TouchableOpacity
  accessibilityState={{ busy: loading }}
>
```

### Sorun 4: Hata mesajı okunmuyor

**Neden:** `accessibilityRole="alert"` eksik

**Çözüm:**
```javascript
<Text accessibilityRole="alert">
  Hata mesajı
</Text>
```

---

## 📝 Test Raporu Şablonu

```
Test Tarihi: [Tarih]
Test Cihazı: [iOS/Android]
Screen Reader: [VoiceOver/TalkBack]
Versiyon: [Uygulama versiyonu]

Ekran: [Ekran adı]
✅/❌ Tüm elementler okunabilir
✅/❌ Butonlar çalışıyor
✅/❌ Form alanları erişilebilir
✅/❌ Loading durumları bildiriliyor
✅/❌ Hata mesajları okunuyor

Notlar:
[Varsa sorunlar ve çözümler]
```

---

## 🎯 Hızlı Test Senaryosu (5 Dakika)

1. **VoiceOver/TalkBack'i açın**
2. **Uygulamayı başlatın**
3. **Login ekranında:**
   - Email ve şifre alanlarını bulun
   - Giriş butonunu bulun
   - Kayıt linkini bulun
4. **Giriş yapın**
5. **Home ekranında:**
   - Tüm menü butonlarını bulun
   - Her butona çift dokunun
   - Doğru ekrana yönlendirildiğinizi kontrol edin

**✅ Başarı Kriterleri:**
- Tüm elementler okunabilir
- Tüm butonlar çalışıyor
- Navigasyon sorunsuz

---

## 📞 Destek

Sorun yaşarsanız:
1. Hangi ekranda olduğunu belirtin
2. Hangi screen reader kullandığınızı belirtin
3. Beklenen davranışı açıklayın
4. Gerçek davranışı açıklayın
5. Ekran görüntüsü veya video ekleyin

---

**Son Güncelleme**: Erişilebilirlik test kılavuzu oluşturulduğu tarih

