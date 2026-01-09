# OMRChecker Entegrasyon Planı

## 1. OMRChecker'ı Kurma

### Adımlar
- `backend/omr-service` dizinine git
- OMRChecker'ı git clone ile al
- Gerekli bağımlılıkları kur
- OMRChecker'ın yapısını incele ve kullanımını anla

## 2. Mevcut Kodu Yedekleme

### Yedeklenecek Dosyalar
- `backend/omr-service/omr_processor.py` → `backend/omr-service/omr_processor.py.backup`
- Mevcut kod çalışmazsa geri dönebilmek için

## 3. OMRChecker Yapısını İnceleme

### Kontrol Edilecekler
- OMRChecker'ın ana dosyası (`main.py` veya benzeri)
- Template formatı (`template.json` veya benzeri)
- API kullanımı (fonksiyon imzaları, parametreler)
- Görüntü formatı gereksinimleri (base64, file path, vb.)

## 4. Basit 5 Soruluk Template Oluşturma

### Template Özellikleri
- 5 soru
- A-B-C-D-E şıkları
- `template.json` formatında
- Köşelerde referans noktaları (markers)

### Dosya Konumu
- `backend/omr-service/templates/simple_5q.json`

## 5. Flask API Güncelleme (`app.py`)

### Değişiklikler
- `omr_processor` import'unu kaldır (yedeklendi)
- OMRChecker'ı import et
- `/api/omr/process` endpoint'ini OMRChecker kullanacak şekilde güncelle
- `/api/omr/detect-corners` endpoint'ini OMRChecker ile uyumlu hale getir (gerekirse)

### API Response Formatı (Aynı Kalacak)
```json
{
  "success": true,
  "answers": {"1": "A", "2": "B", ...},
  "confidence": 0.95,
  "score": 15,
  "maxScore": 20,
  "percentage": 75.0
}
```

## 6. Yeni Optik Form PDF Oluşturma

### Form Özellikleri
- 5 soru
- A-B-C-D-E şıkları
- OMRChecker template sistemine uygun
- Yazdırılabilir A4 PDF
- Köşelerde referans noktaları (markers)

### Dosya Konumu
- `backend/omr-service/templates/simple_5q.pdf`

## 7. Test ve Doğrulama

### Test Senaryoları
1. Basit test görüntüsü ile OMRChecker'ı test et
2. Flask API endpoint'lerini test et
3. Mobil uygulamadan entegrasyon testi
4. Gerçek form ile test

## 8. Requirements.txt Güncelleme

### Eklenecek Paketler
- OMRChecker'ın gerektirdiği tüm paketler
- PDF oluşturma için gerekli paketler (reportlab veya benzeri)

## Notlar
- Mobil uygulama zaten base64 image gönderiyor, API response formatı aynı kalacak
- Mevcut `omr_processor.py` yedeklendi, geri dönüş mümkün
- OMRChecker'ın template sistemi kullanılacak
- Köşe tespiti OMRChecker'ın kendi metodları ile yapılacak

