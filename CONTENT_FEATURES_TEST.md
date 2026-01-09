# İçerik Yönetimi ve Not Alma Test Kılavuzu

## 📋 Genel Bakış

Bu kılavuz, e-Kampüs benzeri içerik yönetimi özelliklerinin nasıl test edileceğini açıklar.

## 🗄️ Veritabanı Kurulumu

### 1. Yeni Tabloları Oluştur

```bash
cd backend
psql -U postgres -d lms_db -f course_content_schema.sql
```

Bu komut şu tabloları oluşturur:
- `course_sections` - Haftalık bölümler
- `course_contents` - İçerikler (PDF, Video, Link)
- `content_notes` - Öğrenci notları
- `content_downloads` - İndirme geçmişi

## 🧑‍🏫 Instructor (Öğretmen) Test Senaryoları

### Test 1: Haftalık Bölüm Oluşturma

1. **Giriş Yapın:**
   - Email: `ogretmen@test.com` veya `instructor@test.com`
   - Şifre: `123456`

2. **Derslerim'e gidin:**
   - Ana ekranda "📚 Derslerim" butonuna tıklayın

3. **Bir ders seçin:**
   - Ders listesinden bir derse tıklayın

4. **Bölüm Oluştur:**
   - "Haftalık Bölümler" bölümünde "+ Bölüm Ekle" butonuna tıklayın
   - Bölüm Başlığı: `1. Hafta`
   - Hafta Numarası: `1`
   - Açıklama (opsiyonel): `İlk hafta içeriği`
   - "Oluştur" butonuna tıklayın

5. **Beklenen Sonuç:**
   - Bölüm başarıyla oluşturulmalı
   - Ders detay ekranında "1. Hafta" görünmeli

### Test 2: İçerik Ekleme (PDF)

1. **Bölümü Genişletin:**
   - "1. Hafta" bölümüne tıklayın (▶ ikonu ▼ olmalı)

2. **İçerik Ekle:**
   - "İçerik Ekle" butonuna tıklayın
   - İçerik Tipi: `PDF` seçin
   - İçerik Başlığı: `Ders Notları - 1. Hafta`
   - PDF URL: `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`
   - "Oluştur" butonuna tıklayın

3. **Beklenen Sonuç:**
   - PDF içeriği bölümün altında görünmeli
   - 📄 ikonu ile gösterilmeli

### Test 3: İçerik Ekleme (Video)

1. **Yeni İçerik Ekle:**
   - "İçerik Ekle" butonuna tıklayın
   - İçerik Tipi: `Video` seçin
   - İçerik Başlığı: `Video Ders - 1. Hafta`
   - Video URL: `https://www.youtube.com/watch?v=dQw4w9WgXcQ` (veya başka bir YouTube linki)
   - "Oluştur" butonuna tıklayın

2. **Beklenen Sonuç:**
   - Video içeriği bölümün altında görünmeli
   - 🎥 ikonu ile gösterilmeli

### Test 4: İçerik Silme

1. **İçeriği Sil:**
   - Bir içeriğin yanındaki ✕ butonuna tıklayın
   - Onay mesajında "Evet" seçin

2. **Beklenen Sonuç:**
   - İçerik silinmeli ve listeden kalkmalı

### Test 5: Bölüm Silme

1. **Bölümü Sil:**
   - Bölüm başlığının yanındaki ✕ butonuna tıklayın
   - Onay mesajında "Evet" seçin

2. **Beklenen Sonuç:**
   - Bölüm ve içindeki tüm içerikler silinmeli

## 👨‍🎓 Student (Öğrenci) Test Senaryoları

### Test 6: Ders İçeriğini Görüntüleme

1. **Giriş Yapın:**
   - Email: `ogrenci@test.com` veya `student@test.com`
   - Şifre: `123456`

2. **Derslerim'e gidin:**
   - Ana ekranda "📚 Derslerim" butonuna tıklayın

3. **Bir ders seçin:**
   - Ders listesinden bir derse tıklayın

4. **Beklenen Sonuç:**
   - Ders detay ekranı açılmalı
   - "Genel" bölümü görünmeli
   - "Haftalık Bölümler" görünmeli
   - Bölümler daraltılmış (▶) durumda olmalı

### Test 7: PDF Görüntüleme

1. **Bölümü Genişletin:**
   - "1. Hafta" bölümüne tıklayın

2. **PDF'e Tıklayın:**
   - PDF içeriğine tıklayın

3. **Beklenen Sonuç:**
   - PDF görüntüleyici açılmalı
   - PDF içeriği görüntülenebilmeli
   - Zoom, arama, yer imi özellikleri çalışmalı

### Test 8: Video İzleme

1. **Video'ya Tıklayın:**
   - Video içeriğine tıklayın

2. **Beklenen Sonuç:**
   - Video oynatıcı açılmalı
   - Video oynatılabilmeli

### Test 9: Not Alma (PDF)

1. **PDF İçeriğine Not Ekle:**
   - PDF içeriğinin yanındaki 📝 butonuna tıklayın
   - Not Metni: `Bu sayfada önemli bir konu var`
   - Sayfa Numarası: `5` (opsiyonel)
   - "Notu Kaydet" butonuna tıklayın

2. **Beklenen Sonuç:**
   - Not başarıyla kaydedilmeli
   - "Notlarım" listesinde görünmeli
   - Sayfa numarası bilgisi görünmeli

### Test 10: Not Alma (Video)

1. **Video İçeriğine Not Ekle:**
   - Video içeriğinin yanındaki 📝 butonuna tıklayın
   - Not Metni: `Burada önemli bir açıklama yapıldı`
   - Zaman Damgası: `120` (saniye cinsinden)
   - "Notu Kaydet" butonuna tıklayın

2. **Beklenen Sonuç:**
   - Not başarıyla kaydedilmeli
   - "Notlarım" listesinde görünmeli
   - Zaman damgası bilgisi görünmeli

### Test 11: Not Silme

1. **Notu Sil:**
   - Notun yanındaki ✕ butonuna tıklayın
   - Onay mesajında "Evet" seçin

2. **Beklenen Sonuç:**
   - Not silinmeli ve listeden kalkmalı

### Test 12: İndirme (Placeholder)

1. **İndirme Butonuna Tıklayın:**
   - İçeriğin yanındaki ⬇️ butonuna tıklayın

2. **Beklenen Sonuç:**
   - "İndirme özelliği yakında eklenecek" mesajı görünmeli
   - (Şimdilik placeholder, expo-file-system entegrasyonu yapılacak)

## 🔍 Hızlı Test Checklist

### Instructor
- [ ] Haftalık bölüm oluşturulabiliyor
- [ ] PDF içeriği eklenebiliyor
- [ ] Video içeriği eklenebiliyor
- [ ] Link içeriği eklenebiliyor
- [ ] İçerik silinebiliyor
- [ ] Bölüm silinebiliyor

### Student
- [ ] Ders içerikleri görüntülenebiliyor
- [ ] PDF açılabiliyor
- [ ] Video oynatılabiliyor
- [ ] PDF'e not eklenebiliyor (sayfa numarası ile)
- [ ] Video'ya not eklenebiliyor (zaman damgası ile)
- [ ] Notlar görüntülenebiliyor
- [ ] Notlar silinebiliyor
- [ ] İndirme butonu görünüyor (placeholder)

## 🐛 Bilinen Sorunlar

- İndirme özelliği henüz tam olarak implement edilmedi (expo-file-system entegrasyonu gerekli)
- PDF ve video URL'lerinin geçerli olması gerekiyor

## 📝 Notlar

- Tüm içerikler course_sections ve course_contents tablolarında saklanır
- Notlar content_notes tablosunda saklanır
- Her öğrenci sadece kendi notlarını görebilir
- Instructor'lar içerikleri ekleyip silebilir, öğrenciler sadece görüntüleyebilir

---

**Son Güncelleme**: İçerik yönetimi ve not alma özellikleri eklendiği tarih

