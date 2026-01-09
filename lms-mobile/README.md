# LMS Mobile

LMS (Learning Management System) mobil uygulaması - Expo React Native

## Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. Uygulamayı başlatın:
```bash
npm start
```

## Özellikler

- Kullanıcı girişi ve kayıt
- JWT token tabanlı kimlik doğrulama
- AsyncStorage ile token persist
- React Navigation ile ekran yönetimi
- Axios ile API entegrasyonu

## API Bağlantısı

- Android Emülatör: `http://10.0.2.2:3000/api`
- iOS Simülatör/Web: `http://localhost:3000/api`

## Klasör Yapısı

```
src/
  screens/       - Ekranlar
  components/    - Yeniden kullanılabilir bileşenler
  services/      - API servisleri
  context/        - Context API
  navigation/     - Navigasyon yapılandırması
```

