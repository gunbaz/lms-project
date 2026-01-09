"""
Generate OMR form PDF compatible with OMRChecker template system
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.lib.colors import black, white
import json
from pathlib import Path

# Template dosyasını oku
template_path = Path(__file__).parent / "templates" / "simple_5q.json"
with open(template_path, 'r', encoding='utf-8') as f:
    template = json.load(f)

# Template boyutları (piksel cinsinden - CropOnMarkers sonrası normalize edilmiş)
TEMPLATE_WIDTH = template['pageDimensions'][0]  # 1000
TEMPLATE_HEIGHT = template['pageDimensions'][1]  # 1500
BUBBLE_SIZE = template['bubbleDimensions'][0]  # 37

# A4 boyutları (points cinsinden - ReportLab default)
# A4: 595 x 841 points (210mm x 297mm)
A4_WIDTH_PT = 595
A4_HEIGHT_PT = 841

# PDF'deki gerçek koordinatlar (points cinsinden, sol üstten)
# Q1 ilk bubble (A şıkkı): [141, 269]
ORIGIN_X_PT = 141  # points
ORIGIN_Y_PT = 269  # points (üstten)
BUBBLES_GAP_PT = 43  # points (bubble'lar arası yatay mesafe)
LABELS_GAP_PT = 51  # points (satırlar arası dikey mesafe)
BUBBLE_DIAMETER_PT = 22  # points (bubble çapı)

# Template koordinatlarına dönüştürme (PDF points -> Template pixels)
# PDF: 595 x 841 points -> Template: 1000 x 1500 pixels
SCALE_X_PT_TO_TEMPLATE = TEMPLATE_WIDTH / A4_WIDTH_PT  # 1000 / 595 ≈ 1.68
SCALE_Y_PT_TO_TEMPLATE = TEMPLATE_HEIGHT / A4_HEIGHT_PT  # 1500 / 841 ≈ 1.78

# Template koordinatları (template.json'daki değerler)
field_block = template['fieldBlocks']['MCQ_Block_Q1_5']
ORIGIN_X = field_block['origin'][0]  # 237 (template pixels)
ORIGIN_Y = field_block['origin'][1]  # 479 (template pixels)
BUBBLES_GAP = field_block['bubblesGap']  # 72 (template pixels)
LABELS_GAP = field_block['labelsGap']  # 91 (template pixels)

# PDF üretimi için points cinsinden değerler
BUBBLE_RADIUS_PT = BUBBLE_DIAMETER_PT / 2  # 11 points

# Marker boyutu (küçük siyah kareler köşelerde)
MARKER_SIZE_PT = 28.35  # 10mm = 28.35 points (1mm = 2.835 points)
MARKER_MARGIN_PT = 42.52  # 15mm = 42.52 points

# Choice labels (A, B, C, D, E)
CHOICE_LABELS = ['A', 'B', 'C', 'D', 'E']
NUM_QUESTIONS = 5

def draw_bubble(c, x, y, diameter, filled=False):
    """Draw a circular bubble at position (x, y) with given diameter in points"""
    c.setStrokeColor(black)
    c.setFillColor(white if not filled else black)
    radius = diameter / 2
    c.circle(x, y, radius, fill=1, stroke=1)

def draw_marker(c, x, y, size):
    """Draw a black square marker at position (x, y)"""
    c.setStrokeColor(black)
    c.setFillColor(black)
    c.rect(x - size/2, y - size/2, size, size, fill=1, stroke=0)

def generate_form(output_path):
    """Generate OMR form PDF"""
    # PDF canvas oluştur (A4 boyutunda)
    c = canvas.Canvas(str(output_path), pagesize=A4)
    width, height = A4  # width=595, height=841 points
    
    # Başlık
    c.setFont("Helvetica-Bold", 18)
    title = "LMS SINAV FORMU"
    title_width = c.stringWidth(title, "Helvetica-Bold", 18)
    c.drawString((width - title_width) / 2, height - 30*mm, title)
    
    # AD SOYAD alanı
    c.setFont("Helvetica", 12)
    c.drawString(30*mm, height - 60*mm, "AD SOYAD: ")
    # Çizgi
    c.line(80*mm, height - 60*mm, 170*mm, height - 60*mm)
    
    # NO alanı
    c.drawString(30*mm, height - 75*mm, "NO: ")
    # Çizgi
    c.line(55*mm, height - 75*mm, 100*mm, height - 75*mm)
    
    # Marker'ları 4 köşeye yerleştir (15mm margin, 10mm size)
    # Sol üst
    draw_marker(c, MARKER_MARGIN_PT, height - MARKER_MARGIN_PT, MARKER_SIZE_PT)
    # Sağ üst
    draw_marker(c, width - MARKER_MARGIN_PT, height - MARKER_MARGIN_PT, MARKER_SIZE_PT)
    # Sol alt
    draw_marker(c, MARKER_MARGIN_PT, MARKER_MARGIN_PT, MARKER_SIZE_PT)
    # Sağ alt
    draw_marker(c, width - MARKER_MARGIN_PT, MARKER_MARGIN_PT, MARKER_SIZE_PT)
    
    # Sorular bölümü başlığı
    c.setFont("Helvetica-Bold", 14)
    c.drawString(30*mm, height - 100*mm, "SORULAR:")
    
    # PDF'deki gerçek koordinatları kullan (points cinsinden)
    # Q1 ilk bubble: [141, 269] points (sol üstten)
    # ReportLab koordinat sistemi: sol-alt köşe (0,0), y yukarıya
    start_x_pt = ORIGIN_X_PT  # 141 points
    start_y_from_top_pt = ORIGIN_Y_PT  # 269 points (üstten)
    start_y_from_bottom_pt = height - start_y_from_top_pt  # 841 - 269 = 572 points (alttan)
    
    # Her soru için
    for q_num in range(1, NUM_QUESTIONS + 1):
        # Soru pozisyonu (her soru arasında LABELS_GAP_PT points boşluk)
        y_offset_pt = (q_num - 1) * LABELS_GAP_PT  # Soru numarasına göre offset
        y_pos_pt = start_y_from_bottom_pt - y_offset_pt  # PDF'de alttan yukarıya (ReportLab sistemi)
        
        # Soru numarası (bubble'ların soluna)
        c.setFont("Helvetica-Bold", 12)
        c.drawString(start_x_pt - 40, y_pos_pt, f"{q_num}.")
        
        # Her şık için (A, B, C, D, E)
        for choice_idx, choice_label in enumerate(CHOICE_LABELS):
            # Bubble pozisyonu (horizontal, şıklar arasında BUBBLES_GAP_PT points boşluk)
            x_offset_pt = choice_idx * BUBBLES_GAP_PT  # Şık indeksine göre offset
            bubble_x_pt = start_x_pt + x_offset_pt
            bubble_y_pt = y_pos_pt
            
            # Şık etiketi (bubble'ın soluna, biraz yukarıda)
            c.setFont("Helvetica", 10)
            c.drawString(bubble_x_pt - 15, bubble_y_pt + 5, choice_label)
            
            # Bubble çiz (boş daire, 22 points çap)
            draw_bubble(c, bubble_x_pt, bubble_y_pt, BUBBLE_DIAMETER_PT, filled=False)
    
    # Alt bilgi
    c.setFont("Helvetica", 8)
    info_text = "Bu formu doldururken siyah kalem kullanınız ve yalnızca bir şık işaretleyiniz."
    c.drawString(30*mm, 20*mm, info_text)
    
    # PDF'i kaydet
    c.save()
    print(f"PDF form oluşturuldu: {output_path}")

if __name__ == "__main__":
    # Çıktı dizini
    output_dir = Path(__file__).parent / "forms"
    output_dir.mkdir(exist_ok=True)
    
    # PDF dosyasını oluştur (timestamp ekleyerek)
    from datetime import datetime
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_path = output_dir / f"simple_5q_form_{timestamp}.pdf"
    generate_form(output_path)
    print(f"Form başarıyla oluşturuldu: {output_path}")
    
    # Ayrıca orijinal isimle de kopyala (eğer mümkünse)
    original_path = output_dir / "simple_5q_form.pdf"
    try:
        import shutil
        if original_path.exists():
            original_path.unlink()
        shutil.copy2(output_path, original_path)
        print(f"Form ayrıca kopyalandı: {original_path}")
    except Exception as e:
        print(f"Uyarı: Orijinal dosyaya kopyalanamadı: {e}")

