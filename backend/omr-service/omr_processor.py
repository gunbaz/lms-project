"""
OMR Processor v2 - L Köşe İşaretli Optik Form Okuyucu
=====================================================
Bu versiyon 4 köşedeki L işaretlerini referans alarak çalışır.
Perspektif düzeltme sonrası sabit koordinatlar kullanır.

Özellikler:
- L köşe işareti tespiti (anchor detection)
- Perspektif düzeltme (4 nokta transformasyonu)  
- Sabit koordinat tabanlı şık okuma
- %50 siyahlık eşiği ile dolu/boş tespiti
- Çoklu işaret ve boş cevap kontrolü
"""

import cv2
import numpy as np
from PIL import Image
import base64
import io
import os
import logging

logger = logging.getLogger(__name__)


class OMRProcessor:
    """
    5 Soruluk, A-B-C-D-E şıklı optik form okuyucu.
    L köşe işaretleri ile hizalama yapar.
    """

    def __init__(self, num_questions=5, num_choices=5, choice_labels=None):
        self.num_questions = num_questions
        self.num_choices = num_choices
        self.choice_labels = choice_labels or ['A', 'B', 'C', 'D', 'E']
        
        self.debug_mode = False
        self.debug_dir = 'debug_images'
        
        # Sabit çıktı boyutu (perspektif düzeltme sonrası)
        # A4 oranı: 210mm x 297mm ≈ 1:1.414
        self.output_width = 800
        self.output_height = 1132  # 800 * 1.414
        
        # Eşik değerleri
        self.FILL_THRESHOLD = 0.35  # Dolu kabul eşiği (%35 siyahlık - daha düşük)
        self.EMPTY_THRESHOLD = 0.15  # Boş kabul eşiği
        
        # =====================================================
        # ŞIK KOORDİNATLARI (Perspektif düzeltme sonrası)
        # =====================================================
        # Bu koordinatlar output_width x output_height görüntü için
        # YÜZDELİK değerler (0-100 arası)
        # 
        # Form yapısı:
        # - L işaretleri margin = 20mm (A4'te ~9.5%)
        # - Şıklar formun ortasında, ~%30-75 x aralığında
        # - Satırlar ~%25'ten başlıyor (başlık alanından sonra)
        # =====================================================
        
        # Her soru için şık merkezleri (x%, y%)
        # NOT: Y koordinatları yukarıdan aşağıya artar
        self.choice_coordinates = {
            1: {'A': (32, 31), 'B': (41, 31), 'C': (50, 31), 'D': (59, 31), 'E': (68, 31)},
            2: {'A': (32, 37), 'B': (41, 37), 'C': (50, 37), 'D': (59, 37), 'E': (68, 37)},
            3: {'A': (32, 43), 'B': (41, 43), 'C': (50, 43), 'D': (59, 43), 'E': (68, 43)},
            4: {'A': (32, 49), 'B': (41, 49), 'C': (50, 49), 'D': (59, 49), 'E': (68, 49)},
            5: {'A': (32, 55), 'B': (41, 55), 'C': (50, 55), 'D': (59, 55), 'E': (68, 55)},
        }
        
        # Şık daire yarıçapı (piksel olarak hesaplanacak)
        self.bubble_radius_percent = 2.5  # Görüntü genişliğinin %2.5'i

    def set_debug_mode(self, enabled=True):
        """Debug modunu aç/kapa"""
        self.debug_mode = enabled
        if enabled and not os.path.exists(self.debug_dir):
            os.makedirs(self.debug_dir)
            logger.info(f"Debug dizini oluşturuldu: {self.debug_dir}")

    def save_debug(self, name, image):
        """Debug görüntüsü kaydet"""
        if self.debug_mode:
            path = os.path.join(self.debug_dir, f'{name}.png')
            cv2.imwrite(path, image)
            logger.debug(f"Debug görüntü kaydedildi: {path}")

    def load_image_from_base64(self, base64_string):
        """Base64 string'den görüntü yükle"""
        try:
            # Data URL prefix'ini kaldır
            if ',' in base64_string:
                base64_string = base64_string.split(',')[1]
            
            image_data = base64.b64decode(base64_string)
            pil_image = Image.open(io.BytesIO(image_data))
            
            # RGB'ye dönüştür
            if pil_image.mode != 'RGB':
                pil_image = pil_image.convert('RGB')
            
            # NumPy array'e çevir ve BGR'ye dönüştür (OpenCV formatı)
            image_array = np.array(pil_image)
            return cv2.cvtColor(image_array, cv2.COLOR_RGB2BGR)
            
        except Exception as e:
            raise Exception(f"Görüntü yüklenemedi: {str(e)}")

    def _order_points(self, pts):
        """
        4 köşe noktasını sırala: sol-üst, sağ-üst, sağ-alt, sol-alt
        """
        rect = np.zeros((4, 2), dtype=np.float32)
        
        # x+y toplamı: sol-üst en küçük, sağ-alt en büyük
        s = pts.sum(axis=1)
        rect[0] = pts[np.argmin(s)]  # Sol-üst
        rect[2] = pts[np.argmax(s)]  # Sağ-alt
        
        # x-y farkı: sağ-üst en küçük, sol-alt en büyük
        diff = np.diff(pts, axis=1)
        rect[1] = pts[np.argmin(diff)]  # Sağ-üst
        rect[3] = pts[np.argmax(diff)]  # Sol-alt
        
        return rect

    def find_l_markers(self, image):
        """
        4 köşedeki L işaretlerini bul.
        Her köşede kalın siyah L şekli aranır.
        
        Returns: 4 köşe noktası (numpy array) veya None
        """
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        height, width = gray.shape
        
        self.save_debug('01_gray', gray)
        
        # Gaussian blur ile gürültüyü azalt
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Otsu threshold - siyah/beyaz ayırımı
        _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        self.save_debug('02_thresh', thresh)
        
        # Morfolojik işlemler - küçük gürültüleri temizle
        kernel = np.ones((3, 3), np.uint8)
        thresh = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
        thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel)
        self.save_debug('03_morph', thresh)
        
        # Konturları bul
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        if not contours:
            logger.warning("Hiç kontur bulunamadı")
            return None
        
        # L şeklindeki konturları filtrele
        l_candidates = []
        min_area = (width * height) * 0.001  # Min %0.1
        max_area = (width * height) * 0.05   # Max %5
        
        for contour in contours:
            area = cv2.contourArea(contour)
            
            # Alan kontrolü
            if area < min_area or area > max_area:
                continue
            
            # Bounding rect
            x, y, w, h = cv2.boundingRect(contour)
            
            # Aspect ratio - L şekli kareye yakın bounding rect'e sahip
            aspect = float(w) / h if h > 0 else 0
            if aspect < 0.5 or aspect > 2.0:
                continue
            
            # Solidity kontrolü - L şekli ~%50-70 solidity'ye sahip
            hull = cv2.convexHull(contour)
            hull_area = cv2.contourArea(hull)
            if hull_area == 0:
                continue
            solidity = float(area) / hull_area
            
            # L şekli için solidity 0.4-0.8 arası olmalı
            if solidity < 0.35 or solidity > 0.85:
                continue
            
            # Merkez noktası
            center_x = x + w // 2
            center_y = y + h // 2
            
            l_candidates.append({
                'contour': contour,
                'center': (center_x, center_y),
                'area': area,
                'bbox': (x, y, w, h),
                'solidity': solidity
            })
        
        logger.info(f"L aday sayısı: {len(l_candidates)}")
        
        if len(l_candidates) < 4:
            # L işaretleri bulunamadı, kağıt konturunu kullan (fallback)
            logger.warning(f"Yeterli L işareti bulunamadı ({len(l_candidates)}/4), kağıt konturu kullanılacak")
            return self.find_paper_contour(image)
        
        # 4 köşeye en yakın L adaylarını bul
        corners = [
            (0, 0),           # Sol-üst
            (width, 0),       # Sağ-üst
            (width, height),  # Sağ-alt
            (0, height)       # Sol-alt
        ]
        
        l_points = []
        used_indices = set()
        
        for corner in corners:
            min_dist = float('inf')
            best_idx = -1
            best_point = None
            
            for idx, candidate in enumerate(l_candidates):
                if idx in used_indices:
                    continue
                    
                cx, cy = candidate['center']
                dist = np.sqrt((cx - corner[0])**2 + (cy - corner[1])**2)
                
                if dist < min_dist:
                    min_dist = dist
                    best_idx = idx
                    best_point = candidate['center']
            
            if best_point is not None:
                l_points.append(best_point)
                used_indices.add(best_idx)
        
        if len(l_points) == 4:
            # Debug: L noktalarını çiz
            if self.debug_mode:
                debug_img = image.copy()
                for i, pt in enumerate(l_points):
                    cv2.circle(debug_img, pt, 20, (0, 255, 0), 3)
                    cv2.putText(debug_img, str(i), pt, cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
                self.save_debug('04_l_markers', debug_img)
            
            return self._order_points(np.array(l_points, dtype=np.float32))
        
        logger.warning("4 köşe noktası bulunamadı")
        return self.find_paper_contour(image)

    def find_paper_contour(self, image):
        """
        Fallback: Kağıdın en büyük dörtgen konturunu bul
        """
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Blur ve threshold
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # Kenar bulma
        edges = cv2.Canny(thresh, 50, 150)
        
        # Morfolojik genişletme
        kernel = np.ones((3, 3), np.uint8)
        edges = cv2.dilate(edges, kernel, iterations=2)
        
        # Konturları bul
        contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        if not contours:
            return None
        
        # En büyük konturu bul
        largest = max(contours, key=cv2.contourArea)
        
        # 4 köşeye yaklaştır
        epsilon = 0.02 * cv2.arcLength(largest, True)
        approx = cv2.approxPolyDP(largest, epsilon, True)
        
        if len(approx) == 4:
            return self._order_points(approx.reshape(4, 2))
        
        # 4 köşe bulunamadı, bounding rect kullan
        x, y, w, h = cv2.boundingRect(largest)
        corners = np.array([
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h]
        ], dtype=np.float32)
        
        return corners

    def warp_perspective(self, image, corners):
        """
        Perspektif düzeltme - kağıdı düz hale getir
        """
        # Hedef noktalar (sabit çıktı boyutu)
        dst = np.array([
            [0, 0],
            [self.output_width - 1, 0],
            [self.output_width - 1, self.output_height - 1],
            [0, self.output_height - 1]
        ], dtype=np.float32)
        
        # Transform matrisi
        M = cv2.getPerspectiveTransform(corners, dst)
        
        # Perspektif düzeltme
        warped = cv2.warpPerspective(image, M, (self.output_width, self.output_height))
        
        self.save_debug('05_warped', warped)
        
        return warped

    def preprocess_for_detection(self, image):
        """
        Şık tespiti için görüntü önişleme
        """
        # Gri tonlama
        if len(image.shape) == 3:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        else:
            gray = image.copy()
        
        # CLAHE - kontrast iyileştirme
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(gray)
        self.save_debug('06_clahe', enhanced)
        
        # Adaptive threshold
        thresh = cv2.adaptiveThreshold(
            enhanced, 255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY_INV,
            15, 4
        )
        self.save_debug('07_thresh_final', thresh)
        
        return thresh

    def detect_answers(self, warped_image):
        """
        Koordinat tabanlı cevap tespiti
        """
        # Önişleme
        thresh = self.preprocess_for_detection(warped_image)
        
        height, width = thresh.shape
        
        # Şık yarıçapı (piksel)
        bubble_radius = int(width * self.bubble_radius_percent / 100)
        
        answers = {}
        confidences = []
        
        # Debug görüntüsü
        debug_img = warped_image.copy() if len(warped_image.shape) == 3 else cv2.cvtColor(warped_image, cv2.COLOR_GRAY2BGR)
        
        for q_num in range(1, self.num_questions + 1):
            q_str = str(q_num)
            
            if q_num not in self.choice_coordinates:
                answers[q_str] = ""
                confidences.append(0.0)
                continue
            
            choice_coords = self.choice_coordinates[q_num]
            choice_blackness = {}
            
            for choice_label in self.choice_labels:
                if choice_label not in choice_coords:
                    continue
                
                # Yüzdelik koordinatları piksele çevir
                x_percent, y_percent = choice_coords[choice_label]
                pixel_x = int(x_percent * width / 100)
                pixel_y = int(y_percent * height / 100)
                
                # Sınır kontrolü
                pixel_x = max(bubble_radius, min(width - bubble_radius, pixel_x))
                pixel_y = max(bubble_radius, min(height - bubble_radius, pixel_y))
                
                # Şık alanını al (kare ROI)
                x1 = pixel_x - bubble_radius
                y1 = pixel_y - bubble_radius
                x2 = pixel_x + bubble_radius
                y2 = pixel_y + bubble_radius
                
                roi = thresh[y1:y2, x1:x2]
                
                if roi.size > 0:
                    # Siyahlık oranı (BINARY_INV'de beyaz = işaretli)
                    white_pixels = np.sum(roi == 255)
                    total_pixels = roi.size
                    blackness = white_pixels / total_pixels
                    
                    choice_blackness[choice_label] = blackness
                    
                    # Debug çizimi
                    color = (0, 255, 0) if blackness > self.FILL_THRESHOLD else (128, 128, 128)
                    cv2.rectangle(debug_img, (x1, y1), (x2, y2), color, 2)
                    cv2.putText(debug_img, f'{choice_label}:{blackness:.2f}', 
                               (x1, y1 - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 0, 255), 1)
            
            # Karar verme
            marked = [(label, val) for label, val in choice_blackness.items() if val > self.FILL_THRESHOLD]
            
            if len(marked) == 0:
                # BOŞ
                answers[q_str] = ""
                confidences.append(0.1)
                logger.info(f"Soru {q_str}: BOŞ (hiçbir şık >{self.FILL_THRESHOLD*100:.0f}%)")
                
            elif len(marked) == 1:
                # TEK CEVAP
                choice, blackness = marked[0]
                answers[q_str] = choice
                confidence = min((blackness - self.FILL_THRESHOLD) / 0.3 + 0.5, 1.0)
                confidences.append(confidence)
                logger.info(f"Soru {q_str}: {choice} (siyahlık: {blackness:.3f})")
                
            else:
                # ÇOKLU İŞARET - en yüksek siyahlıklı olanı seç
                marked.sort(key=lambda x: x[1], reverse=True)
                best_choice, best_blackness = marked[0]
                second_blackness = marked[1][1]
                
                # Eğer fark yeterince büyükse tek cevap kabul et
                if best_blackness - second_blackness > 0.15:
                    answers[q_str] = best_choice
                    confidence = 0.6
                    confidences.append(confidence)
                    logger.info(f"Soru {q_str}: {best_choice} (çoklu ama fark yeterli: {best_blackness:.3f} vs {second_blackness:.3f})")
                else:
                    # Gerçekten çoklu işaret
                    answers[q_str] = "X"
                    confidences.append(0.3)
                    marked_str = ', '.join([f"{m[0]}({m[1]:.2f})" for m in marked])
                    logger.info(f"Soru {q_str}: ÇOKLU İŞARET - {marked_str}")
        
        self.save_debug('08_detection_result', debug_img)
        
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0
        
        return {
            "answers": answers,
            "confidence": round(avg_confidence, 2)
        }

    def process(self, base64_image, debug=False):
        """
        Ana işleme fonksiyonu
        
        Args:
            base64_image: Base64 encoded görüntü
            debug: Debug modunu aç
            
        Returns:
            dict: {success, answers, confidence, error?}
        """
        try:
            self.set_debug_mode(debug)
            logger.info(f"OMR işleme başladı. Soru sayısı: {self.num_questions}")
            
            # 1. Görüntüyü yükle
            image = self.load_image_from_base64(base64_image)
            logger.info(f"Görüntü boyutu: {image.shape}")
            self.save_debug('00_original', image)
            
            # 2. L işaretlerini veya kağıt köşelerini bul
            corners = self.find_l_markers(image)
            
            if corners is None:
                return {
                    "success": False,
                    "error": "Kağıt köşeleri tespit edilemedi. Kağıdı tam çerçeve içine alın.",
                    "answers": {},
                    "confidence": 0.0
                }
            
            # 3. Perspektif düzeltme
            warped = self.warp_perspective(image, corners)
            logger.info("Perspektif düzeltme başarılı")
            
            # 4. Cevapları tespit et
            result = self.detect_answers(warped)
            
            logger.info(f"Sonuç: {result['answers']}, Güven: {result['confidence']}")
            
            return {
                "success": True,
                "answers": result["answers"],
                "confidence": result["confidence"]
            }
            
        except Exception as e:
            error_msg = f"OMR işleme hatası: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return {
                "success": False,
                "error": error_msg,
                "answers": {},
                "confidence": 0.0
            }


# Test için
if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    processor = OMRProcessor(num_questions=5)
    print("OMR Processor v2 hazır")
    print(f"Soru sayısı: {processor.num_questions}")
    print(f"Şık sayısı: {processor.num_choices}")
    print(f"Çıktı boyutu: {processor.output_width}x{processor.output_height}")
