# Haftalık Ders Yapısı Kurulum Kılavuzu

## 📋 Genel Bakış

Bu kılavuz, e-Kampüs benzeri haftalık ders yapısının nasıl kurulacağını açıklar.

## 🗄️ Backend Kurulumu

### 1. Veritabanı Tablolarını Oluştur

```bash
cd backend
psql -U postgres -d lms_db -f course_weeks_schema.sql
```

Bu komut şu tabloları oluşturur:
- `course_weeks` - Ders haftaları (her ders için 12 hafta)
- `week_contents` - Hafta içerikleri (PDF ve YouTube)
- `assignments` - Ödevler
- `assignment_submissions` - Ödev teslimleri

### 2. Paketleri Kur

```bash
cd backend
npm install multer
```

### 3. Upload Klasörlerini Oluştur

```bash
mkdir -p backend/uploads/pdfs
mkdir -p backend/uploads/submissions
```

### 4. Backend'i Başlat

```bash
cd backend
npm run dev
```

## 📱 Mobil Kurulumu

### 1. Paketleri Kur

```bash
cd lms-mobile
npx expo install expo-document-picker
npx expo install expo-file-system
npx expo install expo-linking
npm install @react-native-community/datetimepicker
```

### 2. Uygulamayı Başlat

```bash
cd lms-mobile
npm start
```

## 🧪 Test Senaryoları

### Instructor Olarak Test

1. **Giriş Yapın:**
   - Email: `ogretmen@test.com`
   - Şifre: `123456`

2. **Ders Oluşturun:**
   - Derslerim → Yeni Ders Oluştur
   - Başlık: `Test Dersi`
   - Oluştur

3. **Haftaları Görüntüleyin:**
   - Ders detayına gidin
   - "📚 Haftaları Görüntüle" butonuna tıklayın
   - 12 hafta otomatik oluşturulmuş olmalı

4. **Hafta Detayına Gidin:**
   - Bir haftaya tıklayın (örn: "1. Hafta")

5. **PDF Ekleyin:**
   - "PDF Ekle" butonuna tıklayın
   - Başlık: `Ders Notları - 1. Hafta`
   - PDF seçin
   - Yükle

6. **YouTube Ekleyin:**
   - "YouTube Ekle" butonuna tıklayın
   - Başlık: `Video Ders - 1. Hafta`
   - YouTube URL: `https://www.youtube.com/watch?v=...`
   - Ekle

7. **Ödev Oluşturun:**
   - "Ödev Ekle" butonuna tıklayın
   - Başlık: `1. Hafta Ödevi`
   - Açıklama: `Bu haftanın ödevi...`
   - Son Tarih seçin
   - Oluştur

### Student Olarak Test

1. **Giriş Yapın:**
   - Email: `ogrenci@test.com`
   - Şifre: `123456`

2. **Dersleri Görüntüleyin:**
   - Derslerim → Bir ders seçin

3. **Haftaları Görüntüleyin:**
   - "📚 Haftaları Görüntüle" butonuna tıklayın
   - Haftalar listelenmeli

4. **Hafta Detayına Gidin:**
   - Bir haftaya tıklayın

5. **PDF Görüntüleyin:**
   - PDF içeriğine tıklayın
   - PDF görüntüleyici açılmalı

6. **YouTube İzleyin:**
   - YouTube içeriğine tıklayın
   - YouTube açılmalı

7. **Ödev Teslim Edin:**
   - Ödev kartına tıklayın
   - "Dosya Seç" butonuna tıklayın
   - PDF seçin
   - "Teslim Et" butonuna tıklayın

### Instructor - Teslimleri Görüntüleme

1. **Ödev Detayına Gidin:**
   - Hafta detayında ödev kartına tıklayın

2. **Teslimleri Görüntüleyin:**
   - Teslim eden öğrenciler listelenmeli
   - Her teslim için indirme butonu olmalı

## 🔧 API Endpoints

### Haftalar
- `GET /api/courses/:courseId/weeks` - Haftaları getir
- `POST /api/courses/:courseId/weeks/init` - 12 hafta oluştur

### İçerikler
- `GET /api/weeks/:weekId/contents` - İçerikleri getir
- `POST /api/weeks/:weekId/contents/pdf` - PDF yükle (multipart/form-data)
- `POST /api/weeks/:weekId/contents/youtube` - YouTube ekle
- `DELETE /api/contents/:contentId` - İçerik sil

### Ödevler
- `GET /api/weeks/:weekId/assignments` - Ödevleri getir
- `POST /api/weeks/:weekId/assignments` - Ödev oluştur
- `DELETE /api/assignments/:assignmentId` - Ödev sil
- `POST /api/assignments/:assignmentId/submit` - Ödev teslim et (multipart/form-data)
- `GET /api/assignments/:assignmentId/submissions` - Teslimleri getir (instructor)
- `GET /api/assignments/:assignmentId/my-submission` - Kendi teslimim (student)

## 📝 Önemli Notlar

1. **Otomatik Hafta Oluşturma:** Ders oluşturulunca 12 hafta otomatik oluşturulur.

2. **Dosya Boyutu:** PDF ve ödev dosyaları maksimum 10MB olabilir.

3. **YouTube URL Validasyonu:** YouTube URL'leri `youtube.com` veya `youtu.be` içermelidir.

4. **Son Tarih Kontrolü:** Son tarih geçen ödevlere teslim yapılamaz.

5. **PDF Görüntüleme:** PDF'ler backend'den servis edilir. Android emülatör için `10.0.2.2:3000` kullanılır.

6. **Rol Kontrolleri:**
   - PDF/YouTube/Ödev ekleme: sadece admin ve instructor
   - İçerik görüntüleme: herkes
   - Ödev teslim: sadece student
   - Teslimleri görme: sadece admin ve instructor

## 🐛 Sorun Giderme

### PDF Yüklenmiyor
- Dosya boyutunu kontrol edin (max 10MB)
- Backend'de `uploads/pdfs` klasörünün yazılabilir olduğundan emin olun

### YouTube Açılmıyor
- URL formatını kontrol edin
- İnternet bağlantınızı kontrol edin

### Ödev Teslim Edilemiyor
- Son tarihi kontrol edin
- Dosya formatını kontrol edin (sadece PDF)

---

**Son Güncelleme**: Haftalık ders yapısı eklendiği tarih

