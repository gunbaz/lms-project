# Erişilebilirlik (Accessibility) Dokümantasyonu

Bu proje WCAG 2.1 AA standartlarına uyumludur.

## 🎯 Uygulanan Özellikler

### 1. Screen Reader Desteği
- Tüm interaktif elementlere `accessibilityLabel` eklendi
- `accessibilityRole` özellikleri tanımlandı (button, textbox, header, link, etc.)
- `accessibilityHint` ile ek bilgiler sağlandı

### 2. Touch Target Boyutları
- Minimum touch target boyutu: **44x44 points** (WCAG AA standardı)
- Tüm butonlar ve interaktif elementler bu boyutu karşılar

### 3. Renk Kontrastı
- Light ve Dark mode için yeterli kontrast oranları sağlandı
- Metin ve arka plan renkleri WCAG AA standartlarına uygundur

### 4. Dinamik Tip Desteği
- Sistem font boyutu ayarlarına uyumlu
- Kullanıcı font boyutunu artırdığında UI uyum sağlar

### 5. Durum Bildirimleri
- `accessibilityState` ile disabled, selected, busy durumları bildirilir
- Hata mesajları `accessibilityRole="alert"` ile işaretlendi

## 📱 Kullanılan Accessibility Özellikleri

### Button Component
```javascript
<TouchableOpacity
  accessible={true}
  accessibilityRole="button"
  accessibilityLabel="Giriş Yap"
  accessibilityHint="Hesabınıza giriş yapmak için tıklayın"
  accessibilityState={{ disabled: false, busy: false }}
>
```

### Input Component
```javascript
<TextInput
  accessible={true}
  accessibilityRole="textbox"
  accessibilityLabel="E-posta"
  accessibilityHint="E-posta adresinizi girin"
  accessibilityState={{ invalid: false }}
/>
```

### Header Text
```javascript
<Text
  accessible={true}
  accessibilityRole="header"
  accessibilityLabel="Hoş Geldiniz"
>
```

### Link
```javascript
<Text
  accessible={true}
  accessibilityRole="link"
  accessibilityLabel="Kayıt Ol"
  accessibilityHint="Yeni hesap oluşturmak için tıklayın"
>
```

## 🛠️ Utility Fonksiyonları

`src/utils/accessibility.js` dosyasında yardımcı fonksiyonlar bulunur:

```javascript
import { 
  getButtonAccessibilityProps,
  getInputAccessibilityProps,
  getHeaderAccessibilityProps,
  getLinkAccessibilityProps,
  getListItemAccessibilityProps
} from '../utils/accessibility';

// Kullanım örneği
<TouchableOpacity
  {...getButtonAccessibilityProps(
    'Giriş Yap',
    'Hesabınıza giriş yapmak için tıklayın',
    false,
    false
  )}
>
```

## ✅ Test Edilmesi Gerekenler

### iOS (VoiceOver)
1. Ayarlar → Erişilebilirlik → VoiceOver → Açık
2. Uygulamayı açın
3. Ekrandaki elementleri kaydırarak gezin
4. Tüm butonlar ve inputlar okunabilir olmalı

### Android (TalkBack)
1. Ayarlar → Erişilebilirlik → TalkBack → Açık
2. Uygulamayı açın
3. Ekrandaki elementleri kaydırarak gezin
4. Tüm butonlar ve inputlar okunabilir olmalı

## 📋 WCAG 2.1 AA Kontrol Listesi

- [x] **1.1.1 Non-text Content**: Tüm görseller için alternatif metin
- [x] **1.3.1 Info and Relationships**: Semantic HTML ve accessibility roles
- [x] **1.4.3 Contrast (Minimum)**: 4.5:1 kontrast oranı
- [x] **2.1.1 Keyboard**: Tüm fonksiyonlar klavye ile erişilebilir
- [x] **2.4.4 Link Purpose**: Linklerin amacı açık
- [x] **2.5.5 Target Size**: Minimum 44x44 touch target
- [x] **3.2.4 Consistent Identification**: Tutarlı etiketleme
- [x] **4.1.2 Name, Role, Value**: Tüm UI elementleri için name, role, value

## 🔧 Geliştirme İpuçları

### Yeni Component Eklerken
1. `accessible={true}` ekleyin
2. Uygun `accessibilityRole` seçin
3. Anlamlı `accessibilityLabel` ekleyin
4. Gerekirse `accessibilityHint` ekleyin
5. Durum için `accessibilityState` kullanın

### Örnek: Yeni Buton
```javascript
<TouchableOpacity
  accessible={true}
  accessibilityRole="button"
  accessibilityLabel="Kaydet"
  accessibilityHint="Değişiklikleri kaydetmek için tıklayın"
  accessibilityState={{ disabled: isDisabled }}
  onPress={handleSave}
>
  <Text>Kaydet</Text>
</TouchableOpacity>
```

## 📚 Kaynaklar

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [React Native Accessibility](https://reactnative.dev/docs/accessibility)
- [iOS Accessibility](https://developer.apple.com/accessibility/)
- [Android Accessibility](https://developer.android.com/guide/topics/ui/accessibility)

## 🐛 Sorun Bildirimi

Erişilebilirlik ile ilgili sorunlar için:
1. Hangi ekranda olduğunu belirtin
2. Hangi screen reader kullandığınızı belirtin (VoiceOver/TalkBack)
3. Beklenen davranışı açıklayın
4. Gerçek davranışı açıklayın

---

**Son Güncelleme**: Erişilebilirlik özellikleri eklendiği tarih

