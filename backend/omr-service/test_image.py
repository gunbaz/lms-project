"""
OMR servisi test scripti

Kullanım:
    python test_image.py <image_path>
    
Örnek:
    python test_image.py test_form.jpg
"""

import sys
import base64
import json
from omr_processor import OMRProcessor

def encode_image_to_base64(image_path):
    """Görüntüyü base64'e çevir"""
    try:
        with open(image_path, 'rb') as image_file:
            image_data = image_file.read()
            base64_string = base64.b64encode(image_data).decode('utf-8')
            return base64_string
    except Exception as e:
        print(f"Görüntü yüklenirken hata: {str(e)}")
        return None

def main():
    if len(sys.argv) < 2:
        print("Kullanım: python test_image.py <image_path>")
        print("Örnek: python test_image.py test_form.jpg")
        sys.exit(1)
    
    image_path = sys.argv[1]
    
    print(f"Görüntü yükleniyor: {image_path}")
    
    # Görüntüyü base64'e çevir
    base64_image = encode_image_to_base64(image_path)
    
    if not base64_image:
        print("Görüntü yüklenemedi!")
        sys.exit(1)
    
    print("Görüntü başarıyla yüklendi")
    print("OMR işleme başlatılıyor...")
    
    # OMR Processor oluştur
    processor = OMRProcessor(num_questions=20, num_choices=4)
    processor.set_debug_mode(True)  # Debug modunu aç
    
    # İşleme yap
    result = processor.process(base64_image, debug=True)
    
    # Sonuçları göster
    print("\n" + "="*50)
    print("OMR İŞLEME SONUÇLARI")
    print("="*50)
    
    if result['success']:
        print(f"\nBaşarılı: Evet")
        print(f"Güven Skoru: {result['confidence']}")
        print(f"\nCevaplar:")
        print("-" * 50)
        
        answers = result['answers']
        for question_num in sorted(answers.keys(), key=int):
            answer = answers[question_num]
            if answer:
                print(f"Soru {question_num}: {answer}")
            else:
                print(f"Soru {question_num}: Boş")
        
        print("-" * 50)
        print(f"\nToplam İşaretli: {sum(1 for a in answers.values() if a)}")
        print(f"Toplam Boş: {sum(1 for a in answers.values() if not a)}")
        
        # JSON olarak kaydet
        output_file = 'omr_result.json'
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(result, f, indent=2, ensure_ascii=False)
        print(f"\nSonuçlar kaydedildi: {output_file}")
        
    else:
        print(f"\nBaşarılı: Hayır")
        print(f"Hata: {result.get('error', 'Bilinmeyen hata')}")
    
    print("="*50)

if __name__ == '__main__':
    main()

