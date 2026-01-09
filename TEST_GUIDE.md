# LMS Projesi Test Kılavuzu

Bu dokümantasyon, LMS projesindeki özellikleri nasıl test edeceğinizi açıklar.

## 📋 İçindekiler

1. [Sistem Gereksinimleri](#sistem-gereksinimleri)
2. [Backend Kurulumu ve Çalıştırma](#backend-kurulumu-ve-çalıştırma)
3. [Veritabanı Kurulumu](#veritabanı-kurulumu)
4. [Mobile App Kurulumu ve Çalıştırma](#mobile-app-kurulumu-ve-çalıştırma)
5. [Test Kullanıcıları Oluşturma](#test-kullanıcıları-oluşturma)
6. [Instructor Özelliklerini Test Etme](#instructor-özelliklerini-test-etme)
7. [Student Özelliklerini Test Etme](#student-özelliklerini-test-etme)
8. [Admin Özelliklerini Test Etme](#admin-özelliklerini-test-etme)

---

## 🔧 Sistem Gereksinimleri

- **Node.js**: v18 veya üzeri
- **PostgreSQL**: v18 veya üzeri
- **npm** veya **yarn**
- **Expo CLI**: `npm install -g expo-cli`
- **Android Studio** (Android emülatör için) veya **Xcode** (iOS simülatör için)

---

## 🚀 Backend Kurulumu ve Çalıştırma

### 1. Backend Klasörüne Git

```bash
cd backend
```

### 2. Bağımlılıkları Yükle

```bash
npm install
```

### 3. Environment Dosyasını Oluştur

`.env` dosyasını oluşturun (`.env.example` varsa kopyalayın):

```env
PORT=3000
DATABASE_URL=postgresql://postgres:SIFRE@localhost:5432/lms_db
JWT_SECRET=supersecretkey123
NODE_ENV=development
```

**Not**: `SIFRE` kısmını kendi PostgreSQL şifrenizle değiştirin.

### 4. Veritabanını Oluştur

PostgreSQL'de veritabanını oluşturun:

```sql
CREATE DATABASE lms_db ENCODING 'UTF8';
```

### 5. Veritabanı Tablolarını Oluştur

`init.sql` dosyasını çalıştırın:

```bash
psql -U postgres -d lms_db -f init.sql
```

veya PostgreSQL'e bağlanıp SQL dosyasını çalıştırın:

```bash
psql -U postgres -d lms_db
\i init.sql
```

### 6. Backend'i Başlat

```bash
npm run dev
```

Backend başarıyla çalışıyorsa şu mesajı göreceksiniz:
```
Server running on port 3000
Database connected successfully
```

**Test**: Tarayıcıda `http://localhost:3000/api/health` adresine gidin. `{"status":"ok"}` mesajını görmelisiniz.

---

## 📱 Mobile App Kurulumu ve Çalıştırma

### 1. Mobile App Klasörüne Git

```bash
cd lms-mobile
```

### 2. Bağımlılıkları Yükle

```bash
npm install
```

### 3. API Base URL'i Kontrol Et

`src/services/api.js` dosyasında base URL'in doğru olduğundan emin olun:

- **Android Emülatör**: `http://10.0.2.2:3000/api`
- **iOS Simülatör**: `http://localhost:3000/api`
- **Fiziksel Cihaz**: Bilgisayarınızın IP adresi (örn: `http://192.168.1.100:3000/api`)

### 4. Expo'yu Başlat

```bash
npm start
```

veya

```bash
expo start
```

### 5. Uygulamayı Çalıştır

- **Android**: `a` tuşuna basın veya `npm run android`
- **iOS**: `i` tuşuna basın veya `npm run ios`
- **Web**: `w` tuşuna basın veya `npm run web`

---

## 👤 Test Kullanıcıları Oluşturma

### Yöntem 1: Mobile App Üzerinden Kayıt Olma

1. Mobile app'i açın
2. "Kayıt Ol" butonuna tıklayın
3. Formu doldurun:
   - **Email**: `instructor@test.com`
   - **Şifre**: `123456`
   - **Ad Soyad**: `Test Instructor`
   - **Rol**: `instructor` seçin
4. "Kayıt Ol" butonuna tıklayın

**Diğer roller için:**
- **Student**: `student@test.com` / `123456` / `Test Student` / `student`
- **Admin**: `admin@test.com` / `123456` / `Test Admin` / `admin`

### Yöntem 2: API ile Kayıt Olma (Postman/curl)

**Instructor Oluşturma:**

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

**Student Oluşturma:**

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

**Admin Oluşturma:**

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

### Yöntem 3: PostgreSQL'de Direkt Oluşturma

```sql
-- Şifre hash'i oluşturmak için Node.js kullanın veya bcrypt kullanın
-- Örnek: bcrypt.hash('123456', 10) = '$2a$10$...'

INSERT INTO users (email, password_hash, name, role) 
VALUES (
  'instructor@test.com',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- '123456' hash'i
  'Test Instructor',
  'instructor'
);
```

**Not**: Şifre hash'i için backend'de bir script çalıştırabilirsiniz:

```javascript
// backend/test-hash.js
const bcrypt = require('bcryptjs');
bcrypt.hash('123456', 10).then(hash => console.log(hash));
```

---

## 🎓 Instructor Özelliklerini Test Etme

### 1. Instructor Olarak Giriş Yapma

1. Mobile app'i açın
2. Login ekranında:
   - **Email**: `instructor@test.com`
   - **Şifre**: `123456`
3. "Giriş Yap" butonuna tıklayın
4. **InstructorHome** ekranına yönlendirilmelisiniz

**Beklenen Sonuç:**
- Instructor paneli açılır
- Hoş geldin mesajı görünür
- İstatistikler gösterilir (Toplam Ders: 0, Toplam Sınav: 0)
- Menü öğeleri görünür:
  - 📚 Derslerim
  - ➕ Yeni Ders Oluştur
  - 📷 Optik Tara (YENİ!)
  - ⚙️ Ayarlar

### 2. Yeni Ders Oluşturma

1. InstructorHome ekranında **"Yeni Ders Oluştur"** butonuna tıklayın
2. Formu doldurun:
   - **Ders Başlığı**: `Matematik 101`
   - **Ders Açıklaması**: `Temel matematik dersi` (opsiyonel)
3. **"Oluştur"** butonuna tıklayın
4. Başarı mesajı görünür ve ders listesine dönülür

**Beklenen Sonuç:**
- Ders başarıyla oluşturulur
- InstructorCourses ekranında yeni ders görünür
- İstatistikler güncellenir (Toplam Ders: 1)

### 3. Dersleri Görüntüleme

1. InstructorHome ekranında **"Derslerim"** butonuna tıklayın
2. Oluşturduğunuz derslerin listesi görünür

**Beklenen Sonuç:**
- Tüm dersler listelenir
- Her ders için başlık, açıklama ve tarih görünür
- Pull-to-refresh çalışır

### 4. Ders Detayını Görüntüleme

1. InstructorCourses ekranında bir derse tıklayın
2. CourseDetail ekranı açılır

**Beklenen Sonuç:**
- Ders başlığı ve açıklaması görünür
- "Yeni Sınav Oluştur" butonu görünür
- Sınav listesi görünür (başlangıçta boş)

### 5. Yeni Sınav Oluşturma

1. CourseDetail ekranında **"Yeni Sınav Oluştur"** butonuna tıklayın
2. Formu doldurun:
   - **Sınav Başlığı**: `Vize Sınavı`
   - **Süre (Dakika)**: `60`
3. **"Oluştur"** butonuna tıklayın
4. Başarı mesajı görünür ve ders detayına dönülür

**Beklenen Sonuç:**
- Sınav başarıyla oluşturulur
- CourseDetail ekranında yeni sınav görünür
- İstatistikler güncellenir (Toplam Sınav: 1)

### 6. Sınav Silme

1. CourseDetail ekranında bir sınavın yanındaki **✕** butonuna tıklayın
2. Onay mesajı görünür
3. **"Evet"** butonuna tıklayın

**Beklenen Sonuç:**
- Sınav başarıyla silinir
- Liste güncellenir
- İstatistikler güncellenir

### 7. Optik Tarama (YENİ!)

1. InstructorHome ekranında **"Optik Tara"** 📷 butonuna tıklayın
2. Kamera ekranı açılır
3. Kamera izni istenir (ilk kullanımda)
4. Optik form fotoğrafı çekin
5. Fotoğraf önizlemesi görünür
6. **"Analiz Et"** butonuna tıklayın
7. OMR servisi analiz eder (loading gösterilir)
8. ResultScreen açılır ve sonuçlar gösterilir
9. Sınav seçin (dropdown'dan)
10. **"Sonuçları Kaydet"** butonuna tıklayın
11. Başarı mesajı görünür

**Beklenen Sonuç:**
- Kamera izni doğru şekilde istenir
- Fotoğraf çekilir ve önizlenir
- OMR analizi başarılı olur
- Cevaplar doğru şekilde tespit edilir
- Sonuçlar backend'e kaydedilir
- Ana sayfaya dönülür

**Not**: OMR servisinin çalıştığından emin olun (`http://10.116.67.3:5000/api/omr/health`)

---

## 🎒 Student Özelliklerini Test Etme

### 1. Student Olarak Giriş Yapma

1. Mobile app'i açın
2. Login ekranında:
   - **Email**: `student@test.com`
   - **Şifre**: `123456`
3. "Giriş Yap" butonuna tıklayın
4. **StudentHome** ekranına yönlendirilmelisiniz

**Beklenen Sonuç:**
- Student paneli açılır
- Hoş geldin mesajı görünür
- Menü öğeleri görünür:
  - 📚 Derslerim
  - 📝 Sınavlarım
  - 📊 Notlarım
  - 👤 Profilim
  - ⚙️ Ayarlar

### 2. Dersleri Görüntüleme

**Not**: Student'in dersleri görebilmesi için önce `student_courses` tablosuna kayıt eklenmelidir.

**PostgreSQL'de kayıt ekleme:**

```sql
-- Önce course_id ve student_id'yi bulun
SELECT id FROM courses WHERE title = 'Matematik 101';
SELECT id FROM users WHERE email = 'student@test.com';

-- Student'i derse kaydedin
INSERT INTO student_courses (student_id, course_id, semester, year)
VALUES (
  'student_id_buraya',
  'course_id_buraya',
  'Güz',
  2024
);
```

1. StudentHome ekranında **"Derslerim"** butonuna tıklayın
2. Kayıtlı derslerin listesi görünür

**Beklenen Sonuç:**
- Kayıtlı dersler listelenir
- Dönem filtreleme çalışır
- Her ders için başlık, eğitmen adı görünür

---

## 👨‍💼 Admin Özelliklerini Test Etme

### 1. Admin Olarak Giriş Yapma

1. Mobile app'i açın
2. Login ekranında:
   - **Email**: `admin@test.com`
   - **Şifre**: `123456`
3. "Giriş Yap" butonuna tıklayın
4. **Home** ekranına yönlendirilmelisiniz

**Beklenen Sonuç:**
- Admin paneli açılır
- "Optik Tara" butonu görünür (sadece admin için)
- Diğer menü öğeleri görünür

### 2. Optik Tarama Özelliği

1. Home ekranında **"Optik Tara"** butonuna tıklayın
2. Kamera ekranı açılır
3. Optik form fotoğrafı çekin
4. "Analiz Et" butonuna tıklayın
5. Sonuçları görüntüleyin ve kaydedin

**Beklenen Sonuç:**
- Kamera izni istenir
- Fotoğraf çekilir
- OMR servisi analiz eder
- Sonuçlar gösterilir

---

## 🧪 Genel Test Senaryoları

### Dark Mode Testi

1. Herhangi bir ekranda **Ayarlar** → **Karanlık Mod** açın/kapatın
2. Tüm ekranların tema değişikliğine uyum sağladığını kontrol edin

**Beklenen Sonuç:**
- Arka plan, metin ve kart renkleri değişir
- Tüm ekranlar tutarlı görünür

### Çoklu Dil Testi

1. **Ayarlar** → **Dil** bölümüne gidin
2. Farklı dilleri seçin (Türkçe, İngilizce, Almanca)
3. Tüm ekranların çevrildiğini kontrol edin

**Beklenen Sonuç:**
- Tüm UI metinleri seçilen dile çevrilir
- Değişiklik anında yansır

### Biyometrik Giriş Testi

1. **Ayarlar** → **Biyometrik Giriş** açın
2. Normal giriş yapın (kimlik bilgileri kaydedilir)
3. Çıkış yapın
4. Login ekranında biyometrik giriş butonuna tıklayın
5. Face ID/Touch ID ile doğrulayın

**Beklenen Sonuç:**
- Biyometrik doğrulama başarılı olur
- Otomatik giriş yapılır

---

## 🐛 Sorun Giderme

### Backend Bağlantı Hatası

**Sorun**: Mobile app backend'e bağlanamıyor

**Çözümler:**
1. Backend'in çalıştığından emin olun (`npm run dev`)
2. `src/services/api.js` dosyasındaki base URL'i kontrol edin
3. Firewall ayarlarını kontrol edin
4. Android emülatör için `10.0.2.2` kullanın
5. Fiziksel cihaz için bilgisayarınızın IP adresini kullanın

### Veritabanı Bağlantı Hatası

**Sorun**: Backend veritabanına bağlanamıyor

**Çözümler:**
1. PostgreSQL'in çalıştığından emin olun
2. `.env` dosyasındaki `DATABASE_URL` değerini kontrol edin
3. Şifrenin doğru olduğundan emin olun
4. Veritabanının oluşturulduğundan emin olun

### Token Hatası

**Sorun**: "Unauthorized" veya "Token expired" hatası

**Çözümler:**
1. Çıkış yapıp tekrar giriş yapın
2. Token'ın süresi dolmuş olabilir (24 saat)
3. Backend'deki `JWT_SECRET` değerini kontrol edin

---

## 📝 Test Checklist

Her yeni özellik eklediğinizde şunları test edin:

- [ ] Backend API endpoint'i çalışıyor mu?
- [ ] Mobile app'te ekran doğru görünüyor mu?
- [ ] Dark mode ile uyumlu mu?
- [ ] Çoklu dil desteği var mı?
- [ ] Hata durumları doğru yönetiliyor mu?
- [ ] Loading state'ler gösteriliyor mu?
- [ ] Form validasyonları çalışıyor mu?
- [ ] Navigation doğru çalışıyor mu?
- [ ] Role-based access control çalışıyor mu?

---

## 📞 Destek

Sorun yaşarsanız:
1. Backend loglarını kontrol edin (`console.log` çıktıları)
2. Mobile app loglarını kontrol edin (Expo DevTools)
3. Veritabanı sorgularını kontrol edin
4. Network isteklerini kontrol edin (Chrome DevTools)

---

**Son Güncelleme**: Instructor ve Course özellikleri eklendiği tarih

