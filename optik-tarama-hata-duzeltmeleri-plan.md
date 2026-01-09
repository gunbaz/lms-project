# Optik Tarama Kritik Hata Düzeltmeleri Planı

## Tespit Edilen Sorunlar

1. **Köşe Tespiti Otomatik Çalışıyor**: Her 500ms'de güncelleniyor, kullanıcı sabit köşeler istiyor
2. **Köşeler Yanlış Konumda**: Koordinat ölçekleme sorunu, köşeler rastgele yerlerde görünüyor
3. **Şık Tespiti Çalışmıyor**: 0 kutucuk bulundu (beklenen 25), tüm sorular boş olarak işaretleniyor
4. **Grid Fallback Çalışmıyor**: Grid kullanılsa bile hiçbir şık %75 eşiğini geçmiyor

## 1. Köşe Tespiti Sabitleme

### Sorun
- Köşe tespiti her 500ms'de otomatik çalışıyor
- Kullanıcı fotoğraf çekmeden önce köşelerin sabit kalmasını istiyor
- Fotoğraf, köşeler görünürken çekilmeli

### Çözüm (`lms-mobile/src/screens/ScannerScreen.js`)
- Köşe tespitini sadece ilk başlatmada bir kez çalıştır (veya kullanıcı bir butona bastığında)
- Köşeler tespit edildikten sonra sabit tut
- Interval'ı kaldır veya devre dışı bırak
- Köşeler görünürken fotoğraf çekilsin

## 2. Koordinat Ölçekleme Düzeltmesi

### Sorun
- `Image.getSize()` async callback kullanılıyor, state güncellemesi gecikmeli
- Frame boyutları doğru alınmıyor
- Köşeler yanlış konumda görünüyor (rastgele yerler)

### Çözüm (`lms-mobile/src/screens/ScannerScreen.js`)
- Frame boyutlarını backend'den al (response'a ekle)
- Veya `takePictureAsync` sonucundan width/height kullan
- Koordinat ölçeklemeyi senkron yap
- Aspect ratio'yu dikkate al (frame ve ekran farklı olabilir)

### Çözüm (`backend/omr-service/app.py`)
- Köşe tespiti response'una frame boyutlarını ekle
- `{success: true, corners: [...], image_width: 1920, image_height: 990}`

## 3. Şık Tespiti - Yeni Algoritma (Koordinat Tabanlı)

### Sorun
- 0 kutucuk bulundu (beklenen 25)
- `detect_bubbles_by_contours` hiçbir şık bulamıyor
- Grid fallback kullanılıyor ama yine de çalışmıyor

### Yeni Yaklaşım: Siyah Kenar Algılama + Koordinat Tabanlı Tespit

#### 3.1 Siyah Kenar Algılama ve Kırpma
- Perspektif düzeltme sonrası görüntüde siyah kenarları algıla
- Siyah kenarları (border) tespit et (contour veya edge detection ile)
- Görseli siyah kenarlara göre kırp (crop) - sadece form içeriğini al
- Kırpılmış görüntü üzerinde çalış

#### 3.2 Koordinat Tabanlı Şık Tespiti
- Perspektif düzeltme sonrası görüntü boyutu: 1000x1500 (output_width x output_height)
- Şık koordinatları normalize edilmiş (yüzde) veya piksel koordinatları olarak verilmiş
- Koordinat tablosu:
  ```
  Soru 1: A(30, 70), B(43, 70), C(56, 70), D(69, 70), E(82, 70)
  Soru 2: A(30, 60), B(43, 60), C(56, 60), D(69, 60), E(82, 60)
  Soru 3: A(30, 50), B(43, 50), C(56, 50), D(69, 50), E(82, 50)
  Soru 4: A(30, 40), B(43, 40), C(56, 40), D(69, 40), E(82, 40)
  Soru 5: A(30, 30), B(43, 30), C(56, 30), D(69, 30), E(82, 30)
  ```

#### 3.3 Koordinat Dönüşümü
- Koordinatlar muhtemelen yüzde veya normalize edilmiş (0-100 arası)
- 1000x1500 görüntüde:
  - X koordinatı: `x_percent * 1000 / 100` (örn: 30 → 300 piksel)
  - Y koordinatı: `y_percent * 1500 / 100` (örn: 70 → 1050 piksel)
- Veya koordinatlar zaten piksel cinsinden olabilir - test gerekli

#### 3.4 Yeni Metod: `detect_answers_by_coordinates`
- Perspektif düzeltme sonrası görüntüyü al
- Siyah kenarları algıla ve kırp
- Her soru için verilen koordinatlara göre şık alanlarını belirle
- Her şık alanında siyahlık oranını hesapla (%50 eşiği ile)
- Sonuçları döndür

### Çözüm (`backend/omr-service/omr_processor.py`)

#### 3.1 Siyah Kenar Algılama Metodu
```python
def detect_black_borders(self, warped_image):
    """Siyah kenarları algıla ve kırpma koordinatlarını döndür"""
    # Threshold ile siyah alanları bul
    # En dış siyah konturları tespit et
    # Kırpma koordinatlarını hesapla
    return crop_coords
```

#### 3.2 Koordinat Tabanlı Şık Tespiti
```python
def detect_answers_by_coordinates(self, cropped_image, thresh_image):
    """Verilen koordinatlara göre şıkları tespit et"""
    # Şık koordinatlarını tanımla (sabit)
    # Her şık için belirtilen koordinatta siyahlık oranını hesapla
    # %50 eşiği ile karar ver
```

#### 3.3 Koordinat Tanımları
- Şık koordinatlarını sabit olarak tanımla (class variable veya config)
- Koordinat formatını doğrula (yüzde mi piksel mi?)

## 4. Eşik Değerleri Optimizasyonu

### Sorun
- %75 eşiği çok yüksek, özellikle grid fallback için
- Grid fallback zaten daha az güvenilir, daha düşük eşik kullanılmalı

### Çözüm (`backend/omr-service/omr_processor.py`)
- **Eşik değeri: %75 → %50** (tüm yöntemler için)
- `FILL_THRESHOLD = 0.50` olarak güncelle
- Hem contour hem grid fallback için aynı eşik kullan

## 5. Perspektif Düzeltme Sonrası Görüntü Doğrulama

### Sorun
- Sabit output boyutları (1000x1500) form oranından farklı olabilir
- Bu, şık tespitini bozuyor olabilir

### Çözüm (`backend/omr-service/omr_processor.py`)
- Output boyutlarını dinamik yap (köşelerden hesaplanan en-boy oranına göre)
- Veya formun gerçek oranını koruyarak ölçekle
- Şık tespiti için doğru alan hesaplaması yap

## Dosya Değişiklikleri

1. **`lms-mobile/src/screens/ScannerScreen.js`**
   - Köşe tespitini tek seferlik yap (interval kaldır veya kontrol ekle)
   - Koordinat ölçeklemeyi düzelt (backend'den boyut al veya senkron yap)
   - Köşeler sabit kalmalı

2. **`backend/omr-service/app.py`**
   - Köşe tespiti response'una image_width ve image_height ekle

3. **`backend/omr-service/omr_processor.py`**
   - **Eşik değerini %75 → %50'ye düşür** (`FILL_THRESHOLD = 0.50`)
   - **Yeni metod: `detect_black_borders`** - Siyah kenarları algıla ve kırp
   - **Yeni metod: `detect_answers_by_coordinates`** - Koordinat tabanlı şık tespiti
   - Şık koordinatlarını sabit olarak tanımla (5 soru x 5 şık)
   - Koordinat formatını doğrula (yüzde mi piksel mi?) ve dönüştür
   - `detect_answers` metodunu yeni algoritmayı kullanacak şekilde güncelle

## Test Senaryoları

1. Köşe tespiti: Tek seferlik çalışmalı ve sabit kalmalı
2. Koordinat ölçekleme: Köşeler doğru konumda görünmeli
3. Siyah kenar algılama: Form kenarları doğru tespit edilmeli ve kırpılmalı
4. Koordinat tabanlı şık tespiti: Verilen koordinatlarda şıklar bulunmalı
5. Eşik değerleri: %50 eşiği ile işaretli şıklar tespit edilmeli
6. Koordinat formatı: Yüzde/piksel dönüşümü doğru yapılmalı

## Öncelik Sırası

1. **Yüksek Öncelik**: Şık tespiti düzeltmesi (analiz çalışmıyor)
2. **Yüksek Öncelik**: Grid fallback iyileştirmesi
3. **Orta Öncelik**: Köşe tespiti sabitleme
4. **Orta Öncelik**: Koordinat ölçekleme düzeltmesi

