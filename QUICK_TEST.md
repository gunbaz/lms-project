# 🚀 Hızlı Test Kılavuzu

## Instructor Olarak Giriş Yapma (5 Dakika)

### 1. Backend'i Başlat
```bash
cd backend
npm install
npm run dev
```

### 2. Mobile App'i Başlat
```bash
cd lms-mobile
npm install
npm start
```

### 3. Instructor Hesabı Oluştur

**Yöntem A: Mobile App Üzerinden**
1. App'i aç → "Kayıt Ol"
2. Formu doldur:
   - Email: `instructor@test.com`
   - Şifre: `123456`
   - Ad: `Test Instructor`
   - Rol: `instructor` seç
3. "Kayıt Ol" butonuna tıkla

**Yöntem B: API ile (Postman/curl)**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "instructor@test.com",
    "password": "123456",
    "name": "Test Instructor",
    "role": "instructor"
  }'
```

### 4. Instructor Olarak Giriş Yap
1. Login ekranında:
   - Email: `instructor@test.com`
   - Şifre: `123456`
2. "Giriş Yap" → **InstructorHome** ekranı açılır ✅

### 5. Test Senaryoları

#### ✅ Ders Oluşturma
- InstructorHome → "Yeni Ders Oluştur"
- Başlık: `Matematik 101`
- Açıklama: `Temel matematik`
- "Oluştur" → Başarılı ✅

#### ✅ Dersleri Görüntüleme
- InstructorHome → "Derslerim"
- Oluşturulan dersler listelenir ✅

#### ✅ Sınav Oluşturma
- Ders detayına git → "Yeni Sınav Oluştur"
- Başlık: `Vize Sınavı`
- Süre: `60` dakika
- "Oluştur" → Başarılı ✅

#### ✅ Sınav Silme
- Ders detayında sınavın yanındaki ✕ butonuna tıkla
- Onayla → Sınav silinir ✅

#### ✅ Optik Tarama (YENİ!)
- InstructorHome → "Optik Tara" 📷
- Kamera ekranı açılır ✅
- Optik form fotoğrafı çek
- "Analiz Et" → Sonuçları görüntüle
- Sınav seç ve "Sonuçları Kaydet" ✅

---

## Student Olarak Test Etme

### Student Hesabı Oluştur
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@test.com",
    "password": "123456",
    "name": "Test Student",
    "role": "student"
  }'
```

### Student'i Derse Kaydet (PostgreSQL)
```sql
-- ID'leri bul
SELECT id FROM users WHERE email = 'student@test.com';
SELECT id FROM courses WHERE title = 'Matematik 101';

-- Kaydet
INSERT INTO student_courses (student_id, course_id, semester, year)
VALUES ('student_id', 'course_id', 'Güz', 2024);
```

### Student Olarak Giriş
- Email: `student@test.com`
- Şifre: `123456`
- **StudentHome** ekranı açılır ✅

---

## Admin Olarak Test Etme

### Admin Hesabı Oluştur
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "123456",
    "name": "Test Admin",
    "role": "admin"
  }'
```

### Admin Olarak Giriş
- Email: `admin@test.com`
- Şifre: `123456`
- **Home** ekranı açılır ✅
- "Optik Tara" butonu görünür ✅

---

## 🔍 Hızlı Kontrol Listesi

- [ ] Backend çalışıyor (`http://localhost:3000/api/health`)
- [ ] Mobile app çalışıyor
- [ ] Instructor giriş yapabiliyor
- [ ] Ders oluşturabiliyor
- [ ] Sınav oluşturabiliyor
- [ ] Instructor optik tarama yapabiliyor (YENİ!)
- [ ] Student giriş yapabiliyor
- [ ] Admin giriş yapabiliyor
- [ ] Admin optik tarama yapabiliyor
- [ ] Dark mode çalışıyor
- [ ] Dil değiştirme çalışıyor
- [ ] Erişilebilirlik test edildi (VoiceOver/TalkBack)
- [ ] PDF görüntüleyici test edildi (Zoom, Arama, Yer İmi)
- [ ] Haftalık bölümler ve içerikler test edildi
- [ ] Not alma özelliği test edildi

---

## 📚 İçerik Yönetimi Hızlı Testi

### Instructor Olarak Test

1. **Giriş yapın:** `ogretmen@test.com` / `123456`
2. **Derslerim → Bir ders seçin**
3. **"+ Bölüm Ekle"** → Bölüm oluşturun (örn: "1. Hafta")
4. **Bölümü genişletin** → "İçerik Ekle"
5. **PDF veya Video ekleyin:**
   - PDF: `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`
   - Video: YouTube linki

**Beklenen:** Bölüm ve içerikler görünmeli

### Student Olarak Test

1. **Giriş yapın:** `ogrenci@test.com` / `123456`
2. **Derslerim → Bir ders seçin**
3. **Bölümü genişletin** → İçeriğe tıklayın
4. **PDF/Video açılmalı**
5. **📝 butonuna tıklayın** → Not ekleyin
6. **Notlar görünmeli**

**Beklenen:** İçerikler görüntülenebilmeli, notlar kaydedilebilmeli

**Detaylı test için**: `CONTENT_FEATURES_TEST.md` dosyasına bakın

---

## 📄 PDF Görüntüleyici Testi

### PDF Görüntüleyiciyi Açma

1. **Herhangi bir ekrandan PDF açın:**
   ```javascript
   navigation.navigate('PDFViewer', {
     pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
     title: 'Test PDF',
   });
   ```

2. **Test Senaryoları:**

#### ✅ Zoom Testi
- ➕ butonuna tıklayın → Yakınlaştırma artmalı
- ➖ butonuna tıklayın → Uzaklaştırma azalmalı
- 1:1 butonuna tıklayın → Yakınlaştırma sıfırlanmalı

#### ✅ Arama Testi
- 🔍 butonuna tıklayın → Arama modalı açılmalı
- Metin girin → "Ara" butonuna tıklayın
- PDF içinde arama yapılmalı

#### ✅ Yer İmi Testi
- 📑 butonuna tıklayın → Yer imi kaydedilmeli
- 📍 butonu görünmeli → Yer imine git butonu
- 📍 butonuna tıklayın → Kaydedilen sayfaya gitmeli
- Tekrar 📑 butonuna tıklayın → Yer imi kaldırılmalı

**Beklenen Sonuçlar:**
- PDF yüklenmeli ve görüntülenmeli
- Zoom kontrolleri çalışmalı
- Arama çalışmalı
- Yer imi kaydedilmeli ve geri dönülmeli

**Not**: PDF URL'i geçerli bir PDF dosyasına işaret etmelidir.

**Kurulum**: `npm install react-native-webview` komutunu çalıştırın

---

## ♿ Erişilebilirlik Hızlı Testi (5 Dakika)

### iOS (VoiceOver)
1. **VoiceOver'ı açın**: Ayarlar → Erişilebilirlik → VoiceOver → Açık
   - Veya: Üç kez Side butonuna basın
2. **Uygulamayı açın**
3. **Login ekranında sağa kaydırarak gezin**
   - Tüm elementler okunabilir olmalı
   - "E-posta", "Şifre", "Giriş Yap" butonları bulunmalı
4. **Giriş yapın ve home ekranını test edin**
   - Menü butonları okunabilir olmalı

### Android (TalkBack)
1. **TalkBack'i açın**: Ayarlar → Erişilebilirlik → TalkBack → Açık
2. **Uygulamayı açın**
3. **Login ekranında sağa kaydırarak gezin**
   - Tüm elementler okunabilir olmalı
4. **Giriş yapın ve home ekranını test edin**

**Detaylı test için**: `ACCESSIBILITY_TEST_GUIDE.md` dosyasına bakın

---

**İpucu**: Her yeni özellik eklediğinizde bu kılavuzu güncelleyin!

