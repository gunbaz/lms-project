"""
OMRChecker wrapper for Flask API
Converts base64 images to OMRChecker-compatible format
"""
import base64
import cv2
import numpy as np
from pathlib import Path
from typing import Dict, Optional, Tuple
import sys
import os

# Add OMRChecker to Python path
OMRCHECKER_PATH = Path(__file__).parent / "OMRChecker"
if str(OMRCHECKER_PATH) not in sys.path:
    sys.path.insert(0, str(OMRCHECKER_PATH))

# OMRChecker imports
from src.template import Template
from src.defaults import CONFIG_DEFAULTS
from src.core import ImageInstanceOps
from src.utils.parsing import get_concatenated_response


class OMRCheckerWrapper:
    """Wrapper class for OMRChecker integration"""
    
    def __init__(self, template_path: str):
        """
        Initialize OMRChecker wrapper with template
        
        Args:
            template_path: Path to template.json file
        """
        self.template_path = Path(template_path)
        if not self.template_path.exists():
            raise FileNotFoundError(f"Template file not found: {template_path}")
        
        self.tuning_config = CONFIG_DEFAULTS
        self.template = Template(self.template_path, self.tuning_config)
        self.image_instance_ops = ImageInstanceOps(self.tuning_config)
    
    def load_image_from_base64(self, base64_image: str) -> np.ndarray:
        """
        Load image from base64 string
        
        Args:
            base64_image: Base64 encoded image string (with or without data URI prefix)
        
        Returns:
            Grayscale image as numpy array
        """
        # Remove data URI prefix if present
        if ',' in base64_image:
            base64_image = base64_image.split(',')[1]
        
        # Decode base64
        image_data = base64.b64decode(base64_image)
        nparr = np.frombuffer(image_data, np.uint8)
        
        # Decode image
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if image is None:
            raise ValueError("Failed to decode image from base64")
        
        # Convert to grayscale
        if len(image.shape) == 3:
            image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        return image
    
    def find_paper_corners(self, image: np.ndarray, skip_debug: bool = True) -> Optional[np.ndarray]:
        """
        Find paper corners using OMRChecker's preprocessors
        
        Args:
            image: Grayscale image
            skip_debug: Skip debug image saving
        
        Returns:
            Array of 4 corner points [[x1, y1], [x2, y2], [x3, y3], [x4, y4]] or None
        """
        try:
            # Apply preprocessors
            processed_image = self.image_instance_ops.apply_preprocessors(
                str(self.template_path), image, self.template
            )
            
            if processed_image is None:
                return None
            
            # Find corners using contour detection (simplified approach)
            # This is a basic implementation - OMRChecker uses CropOnMarkers for better detection
            _, thresh = cv2.threshold(processed_image, 127, 255, cv2.THRESH_BINARY)
            contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            if not contours:
                return None
            
            # Find largest contour
            largest_contour = max(contours, key=cv2.contourArea)
            
            # Approximate contour to 4 points
            epsilon = 0.02 * cv2.arcLength(largest_contour, True)
            approx = cv2.approxPolyDP(largest_contour, epsilon, True)
            
            if len(approx) == 4:
                # Return corners in order: top-left, top-right, bottom-right, bottom-left
                corners = approx.reshape(4, 2)
                return corners
            
            # If not 4 points, return bounding rect corners
            x, y, w, h = cv2.boundingRect(largest_contour)
            corners = np.array([
                [x, y],           # top-left
                [x + w, y],       # top-right
                [x + w, y + h],   # bottom-right
                [x, y + h]        # bottom-left
            ])
            return corners
            
        except Exception as e:
            print(f"Error finding corners: {e}")
            return None
    
    def process(self, base64_image: str, debug: bool = False) -> Dict:
        """
        Process OMR form and return answers
        
        Args:
            base64_image: Base64 encoded image string
            debug: Enable debug mode
        
        Returns:
            Dictionary with success, answers, confidence, etc.
        """
        try:
            # Load image from base64
            image = self.load_image_from_base64(base64_image)
            
            # Apply preprocessors
            processed_image = self.image_instance_ops.apply_preprocessors(
                str(self.template_path), image, self.template
            )
            
            if processed_image is None:
                return {
                    "success": False,
                    "error": "Failed to preprocess image (markers not found or page not detected)"
                }
            
            # Read OMR response
            response_dict, final_marked, multi_marked, _ = self.image_instance_ops.read_omr_response(
                self.template, image=processed_image, name="omr_result", save_dir=None
            )
            
            # Get concatenated response (formatted as {"1": "A", "2": "B", ...})
            omr_response = get_concatenated_response(response_dict, self.template)
            
            # Convert response to required format
            answers = {}
            for key, value in omr_response.items():
                # OMRChecker returns labels like "q1", "q2", etc. or "1", "2", etc.
                # Extract question number
                if isinstance(key, str) and key.startswith('q'):
                    question_num = key[1:]  # Remove 'q' prefix
                else:
                    question_num = str(key)
                
                # Convert value to string and uppercase
                if value is None or value == "":
                    answers[question_num] = ""
                else:
                    answers[question_num] = str(value).upper()
            
            # Calculate confidence (simple implementation)
            # Confidence based on number of multi-marked questions
            total_questions = len(answers)
            if total_questions == 0:
                confidence = 0.0
            else:
                # Lower confidence if there are multi-marked questions
                confidence = max(0.5, 1.0 - (multi_marked / total_questions * 0.5))
            
            return {
                "success": True,
                "answers": answers,
                "confidence": confidence,
                "multi_marked": multi_marked
            }
            
        except Exception as e:
            return {
                "success": False,
                "error": f"OMR processing error: {str(e)}"
            }

