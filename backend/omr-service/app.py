#!/usr/bin/env python3
"""
OMR Service - LMS Optik Form Okuyucu
5 Soru, 5 Şık (A-B-C-D-E)
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import numpy as np
import cv2
import os

app = Flask(__name__)
CORS(app)  # Expo'dan gelen istekleri kabul et

# ================= ALTIN AYARLAR =================
START_Y = 199       
ROW_HEIGHT = 77     
START_X = 147       
COL_WIDTH = 80      
BOX_SIZE = 50       
SORU_SAYISI = 5
SIK_SAYISI = 5
SIK_HARFLERI = ['A', 'B', 'C', 'D', 'E']
DETECTION_THRESHOLD = 1200  # Doluluk eşiği
# =================================================


def base64_to_image(base64_string):
    """Base64 string'i OpenCV image'e çevir"""
    if ',' in base64_string:
        base64_string = base64_string.split(',')[1]
    
    image_data = base64.b64decode(base64_string)
    nparr = np.frombuffer(image_data, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    return image


def order_points(pts):
    """4 noktayı sırala: sol-üst, sağ-üst, sağ-alt, sol-alt"""
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect


def four_point_transform(image, pts):
    """Perspektif dönüşümü uygula"""
    rect = order_points(pts)
    (tl, tr, br, bl) = rect
    
    widthA = np.sqrt(((br[0] - bl[0]) ** 2) + ((br[1] - bl[1]) ** 2))
    widthB = np.sqrt(((tr[0] - tl[0]) ** 2) + ((tr[1] - tl[1]) ** 2))
    maxWidth = max(int(widthA), int(widthB))
    
    heightA = np.sqrt(((tr[0] - br[0]) ** 2) + ((tr[1] - br[1]) ** 2))
    heightB = np.sqrt(((tl[0] - bl[0]) ** 2) + ((tl[1] - bl[1]) ** 2))
    maxHeight = max(int(heightA), int(heightB))
    
    dst = np.array([
        [0, 0],
        [maxWidth - 1, 0],
        [maxWidth - 1, maxHeight - 1],
        [0, maxHeight - 1]
    ], dtype="float32")
    
    M = cv2.getPerspectiveTransform(rect, dst)
    return cv2.warpPerspective(image, M, (maxWidth, maxHeight))


def find_paper(image):
    """Kağıdı bul ve 4 köşesini döndür"""
    ratio = image.shape[0] / 500.0
    resized = cv2.resize(image, (int(image.shape[1] / ratio), 500))
    
    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edged = cv2.Canny(blurred, 75, 200)
    
    cnts = cv2.findContours(edged.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cnts = cnts[0] if len(cnts) == 2 else cnts[1]
    cnts = sorted(cnts, key=cv2.contourArea, reverse=True)
    
    screenCnt = None
    for c in cnts:
        peri = cv2.arcLength(c, True)
        approx = cv2.approxPolyDP(c, 0.02 * peri, True)
        if len(approx) == 4:
            screenCnt = approx
            break
    
    if screenCnt is None:
        return None, ratio
    
    return screenCnt, ratio


def process_omr(image):
    """Ana OMR işleme fonksiyonu"""
    try:
        if image is None:
            return {"success": False, "error": "Görüntü okunamadı"}
        
        orig = image.copy()
        
        # 1. Kağıdı bul
        screenCnt, ratio = find_paper(image)
        
        if screenCnt is None:
            return {"success": False, "error": "Siyah çerçeve bulunamadı!"}
        
        # 2. Perspektif düzeltme
        warped = four_point_transform(orig, screenCnt.reshape(4, 2) * ratio)
        warped = cv2.resize(warped, (600, 800))
        
        # 3. Threshold uygula
        warped_gray = cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY)
        thresh = cv2.threshold(warped_gray, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)[1]
        
        # 4. Puanlama
        answers = {}
        details = []
        answered_count = 0
        empty_count = 0
        
        for q_num in range(1, SORU_SAYISI + 1):
            y_min = START_Y + ((q_num - 1) * ROW_HEIGHT)
            y_max = y_min + BOX_SIZE
            
            best_choice = -1
            max_pixels = 0
            option_data = []
            
            for i in range(SIK_SAYISI):
                x_min = START_X + (i * COL_WIDTH)
                x_max = x_min + BOX_SIZE
                
                mask = thresh[y_min:y_max, x_min:x_max]
                total = cv2.countNonZero(mask)
                
                option_data.append({
                    "label": SIK_HARFLERI[i],
                    "pixels": int(total),
                    "filled": total > DETECTION_THRESHOLD
                })
                
                if total > max_pixels:
                    max_pixels = total
                    best_choice = i
            
            # Eşik kontrolü
            if max_pixels < DETECTION_THRESHOLD:
                best_choice = -1
            
            # Sonuç belirle
            if best_choice == -1:
                status = "empty"
                selected = None
                empty_count += 1
            else:
                # Birden fazla işaretli mi kontrol et
                filled_count = sum(1 for opt in option_data if opt["filled"])
                
                if filled_count > 1:
                    status = "multiple"
                    selected = "X"
                else:
                    status = "answered"
                    selected = SIK_HARFLERI[best_choice]
                    answers[str(q_num)] = selected
                    answered_count += 1
            
            details.append({
                "question": q_num,
                "selected": selected,
                "status": status,
                "maxPixels": int(max_pixels),
                "options": option_data
            })
        
        return {
            "success": True,
            "answers": answers,
            "details": details,
            "answeredCount": answered_count,
            "emptyCount": empty_count,
            "totalQuestions": SORU_SAYISI
        }
        
    except Exception as e:
        import traceback
        return {
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc()
        }


# ===== API ENDPOINTS =====

@app.route('/health', methods=['GET'])
def health_check():
    """Sağlık kontrolü"""
    return jsonify({"status": "ok", "service": "omr-service"})


@app.route('/api/omr/process', methods=['POST'])
def process_omr_endpoint():
    """
    OMR işleme endpoint'i
    
    Request body:
    {
        "image": "base64_encoded_image_string"
    }
    
    Response:
    {
        "success": true,
        "answers": {"1": "A", "2": "B", ...},
        "details": [...],
        "answeredCount": 5,
        "totalQuestions": 5
    }
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({"success": False, "error": "JSON body gerekli"}), 400
        
        image_base64 = data.get('image')
        
        if not image_base64:
            return jsonify({"success": False, "error": "'image' alanı gerekli"}), 400
        
        # Base64'ü görüntüye çevir
        image = base64_to_image(image_base64)
        
        if image is None:
            return jsonify({"success": False, "error": "Görüntü decode edilemedi"}), 400
        
        # OMR işle
        result = process_omr(image)
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route('/api/omr/test', methods=['GET'])
def test_endpoint():
    """Test endpoint'i"""
    return jsonify({
        "message": "OMR Service çalışıyor",
        "config": {
            "questions": SORU_SAYISI,
            "options": SIK_SAYISI,
            "start_y": START_Y,
            "row_height": ROW_HEIGHT,
            "start_x": START_X,
            "col_width": COL_WIDTH,
            "box_size": BOX_SIZE,
            "threshold": DETECTION_THRESHOLD
        }
    })


if __name__ == '__main__':
    print("=" * 50)
    print("OMR Service Başlatılıyor...")
    print(f"Soru Sayısı: {SORU_SAYISI}")
    print(f"Şık Sayısı: {SIK_SAYISI}")
    print(f"Koordinatlar: START_Y={START_Y}, ROW_HEIGHT={ROW_HEIGHT}")
    print(f"             START_X={START_X}, COL_WIDTH={COL_WIDTH}")
    print(f"             BOX_SIZE={BOX_SIZE}")
    print(f"Eşik Değeri: {DETECTION_THRESHOLD}")
    print("=" * 50)
    app.run(host='0.0.0.0', port=5000, debug=True)
