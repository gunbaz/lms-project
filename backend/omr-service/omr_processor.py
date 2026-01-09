# OpenCV library for computer vision and image processing operations
import cv2
# NumPy for numerical array operations and mathematical computations
import numpy as np
# PIL (Pillow) for image loading and format conversion
from PIL import Image
# Base64 encoding/decoding for image data transmission
import base64
# IO utilities for handling byte streams
import io
# OS utilities for file system operations
import os
# Logging module for debug and error messages
import logging

# Initialize logger instance for this module
logger = logging.getLogger(__name__)


class OMRProcessor:
    """
    Optical Mark Recognition (OMR) processor for reading filled answer sheets.
    This processor uses L-shaped corner markers for alignment and perspective correction.
    After perspective correction, it uses fixed coordinate-based detection to read answer bubbles.
    """
    def __init__(self, num_questions=5, num_choices=5, choice_labels=None):
        """
        Initialize the OMR processor with configuration parameters.
        
        Args:
            num_questions: Number of questions on the answer sheet (default: 5)
            num_choices: Number of answer choices per question (default: 5)
            choice_labels: List of choice labels, defaults to ['A', 'B', 'C', 'D', 'E']
        """
        # Store the number of questions to process
        self.num_questions = num_questions
        # Store the number of answer choices per question
        self.num_choices = num_choices
        # Store the labels for answer choices, defaulting to A through E
        self.choice_labels = choice_labels or ['A', 'B', 'C', 'D', 'E']
        
        # Debug mode flag - when True, saves intermediate processing images
        self.debug_mode = False
        # Directory path where debug images will be saved
        self.debug_dir = 'debug_images'
        
        # Output image width after perspective correction (in pixels)
        # Based on A4 paper aspect ratio (1:1.414)
        self.output_width = 800
        # Output image height after perspective correction (in pixels)
        # Calculated as width * 1.414 to maintain A4 paper proportions
        self.output_height = 1132
        
        # Threshold for determining if a bubble is filled (35% blackness)
        # Values above this threshold indicate a marked answer
        self.FILL_THRESHOLD = 0.35
        # Threshold for determining if a bubble is empty (15% blackness)
        # Values below this threshold indicate an unmarked answer
        self.EMPTY_THRESHOLD = 0.15
        
        # Predefined coordinates for each answer bubble center
        # Format: {question_number: {choice_label: (x_percent, y_percent)}}
        # Coordinates are percentages (0-100) relative to the warped image size
        # These positions are fixed after perspective correction is applied
        # Y coordinates increase from top to bottom
        self.choice_coordinates = {
            1: {'A': (32, 31), 'B': (41, 31), 'C': (50, 31), 'D': (59, 31), 'E': (68, 31)},
            2: {'A': (32, 37), 'B': (41, 37), 'C': (50, 37), 'D': (59, 37), 'E': (68, 37)},
            3: {'A': (32, 43), 'B': (41, 43), 'C': (50, 43), 'D': (59, 43), 'E': (68, 43)},
            4: {'A': (32, 49), 'B': (41, 49), 'C': (50, 49), 'D': (59, 49), 'E': (68, 49)},
            5: {'A': (32, 55), 'B': (41, 55), 'C': (50, 55), 'D': (59, 55), 'E': (68, 55)},
        }
        
        # Bubble radius as percentage of image width
        # Used to define the region of interest (ROI) around each answer bubble
        # This percentage will be converted to pixels based on the actual image width
        self.bubble_radius_percent = 2.5

    def set_debug_mode(self, enabled=True):
        """
        Enable or disable debug mode.
        When enabled, intermediate processing images are saved to disk for troubleshooting.
        
        Args:
            enabled: Boolean flag to turn debug mode on or off
        """
        # Set the debug mode flag
        self.debug_mode = enabled
        # Create debug directory if it doesn't exist and debug is enabled
        if enabled and not os.path.exists(self.debug_dir):
            os.makedirs(self.debug_dir)
            logger.info(f"Debug dizini oluşturuldu: {self.debug_dir}")

    def save_debug(self, name, image):
        """
        Save an image to the debug directory if debug mode is enabled.
        Useful for troubleshooting and understanding the processing pipeline.
        
        Args:
            name: Filename for the debug image (without extension)
            image: Image array to save (numpy array or OpenCV image)
        """
        # Only save if debug mode is active
        if self.debug_mode:
            # Construct full file path with PNG extension
            path = os.path.join(self.debug_dir, f'{name}.png')
            # Write image to disk using OpenCV
            cv2.imwrite(path, image)
            logger.debug(f"Debug görüntü kaydedildi: {path}")

    def load_image_from_base64(self, base64_string):
        """
        Convert a base64 encoded string to an OpenCV image format (BGR).
        Handles data URL prefixes and various image formats.
        
        Args:
            base64_string: Base64 encoded image string, optionally with data URL prefix
            
        Returns:
            OpenCV image in BGR format (numpy array)
            
        Raises:
            Exception: If image cannot be loaded or decoded
        """
        try:
            # Check if the string contains a data URL prefix (e.g., "data:image/png;base64,")
            # If so, extract only the base64 data part after the comma
            if ',' in base64_string:
                base64_string = base64_string.split(',')[1]
            
            # Decode the base64 string to binary image data
            image_data = base64.b64decode(base64_string)
            # Open the image using PIL from the byte stream
            pil_image = Image.open(io.BytesIO(image_data))
            
            # Convert to RGB if the image is in a different color mode
            # This ensures consistent color channel ordering across different formats
            if pil_image.mode != 'RGB':
                pil_image = pil_image.convert('RGB')
            
            # Convert PIL image to NumPy array
            image_array = np.array(pil_image)
            # Convert from RGB (PIL format) to BGR (OpenCV format)
            # OpenCV uses BGR color ordering by default
            return cv2.cvtColor(image_array, cv2.COLOR_RGB2BGR)
            
        except Exception as e:
            # Re-raise with a more descriptive error message
            raise Exception(f"Görüntü yüklenemedi: {str(e)}")

    def _order_points(self, pts):
        """
        Order four corner points in a consistent order: top-left, top-right, bottom-right, bottom-left.
        This ordering is required for perspective transformation.
        
        Algorithm:
        - Top-left has smallest x+y sum
        - Bottom-right has largest x+y sum
        - Top-right has smallest x-y difference
        - Bottom-left has largest x-y difference
        
        Args:
            pts: Array of 4 corner points (numpy array of shape (4, 2))
            
        Returns:
            Ordered array of 4 points: [top-left, top-right, bottom-right, bottom-left]
        """
        # Initialize output array for ordered points
        rect = np.zeros((4, 2), dtype=np.float32)
        
        # Calculate sum of x and y coordinates for each point
        # Points with smaller sums are closer to top-left corner (origin)
        s = pts.sum(axis=1)
        # Top-left corner has the minimum sum (closest to origin)
        rect[0] = pts[np.argmin(s)]
        # Bottom-right corner has the maximum sum (farthest from origin)
        rect[2] = pts[np.argmax(s)]
        
        # Calculate difference between x and y coordinates
        # This helps identify top-right and bottom-left corners
        diff = np.diff(pts, axis=1)
        # Top-right corner has the minimum difference (x is large, y is small)
        rect[1] = pts[np.argmin(diff)]
        # Bottom-left corner has the maximum difference (x is small, y is large)
        rect[3] = pts[np.argmax(diff)]
        
        return rect

    def find_l_markers(self, image):
        """
        Detect L-shaped corner markers on the answer sheet.
        These markers are used for alignment and perspective correction.
        Returns four corner points if found, otherwise falls back to paper contour detection.
        
        Args:
            image: Input image in BGR format
            
        Returns:
            Four corner points as numpy array (ordered) or None if detection fails
        """
        # Convert color image to grayscale for processing
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        # Get image dimensions for area calculations
        height, width = gray.shape
        
        # Save grayscale image for debugging
        self.save_debug('01_gray', gray)
        
        # Apply Gaussian blur to reduce noise and smooth the image
        # Kernel size of 5x5 provides good balance between noise reduction and detail preservation
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Apply Otsu's thresholding to convert to binary image
        # THRESH_BINARY_INV inverts the result (black becomes white, white becomes black)
        # This makes the dark L markers appear as white regions for easier detection
        _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        self.save_debug('02_thresh', thresh)
        
        # Create a small kernel for morphological operations
        kernel = np.ones((3, 3), np.uint8)
        # Close operation: fills small holes and gaps in the shapes
        thresh = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
        # Open operation: removes small noise and isolated pixels
        thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel)
        self.save_debug('03_morph', thresh)
        
        # Find all external contours in the thresholded image
        # RETR_EXTERNAL retrieves only the outermost contours
        # CHAIN_APPROX_SIMPLE compresses horizontal, vertical, and diagonal segments
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        # If no contours found, return None to trigger fallback method
        if not contours:
            logger.warning("Hiç kontur bulunamadı")
            return None
        
        # List to store potential L marker candidates
        l_candidates = []
        # Minimum area threshold: 0.1% of image area (filters out tiny noise)
        min_area = (width * height) * 0.001
        # Maximum area threshold: 5% of image area (filters out large objects)
        max_area = (width * height) * 0.05
        
        # Iterate through all contours using while loop
        # Converted from for loop to while loop for refactoring
        contour_idx = 0
        while contour_idx < len(contours):
            contour = contours[contour_idx]
            # Calculate the area enclosed by this contour
            area = cv2.contourArea(contour)
            
            # Filter out contours that are too small or too large
            if area < min_area or area > max_area:
                contour_idx += 1
                continue
            
            # Get bounding rectangle of the contour
            # Returns (x, y, width, height) of the smallest rectangle enclosing the contour
            x, y, w, h = cv2.boundingRect(contour)
            
            # Calculate aspect ratio (width to height ratio)
            # L shapes should have roughly square bounding boxes (aspect ratio close to 1.0)
            aspect = float(w) / h if h > 0 else 0
            # Filter out contours that are too elongated or too narrow
            if aspect < 0.5 or aspect > 2.0:
                contour_idx += 1
                continue
            
            # Calculate convex hull of the contour
            # The convex hull is the smallest convex polygon that contains the contour
            hull = cv2.convexHull(contour)
            hull_area = cv2.contourArea(hull)
            # Skip if hull area is zero (invalid contour)
            if hull_area == 0:
                contour_idx += 1
                continue
            # Calculate solidity: ratio of contour area to convex hull area
            # L shapes have moderate solidity (not too compact, not too sparse)
            solidity = float(area) / hull_area
            
            # Filter based on solidity: L shapes typically have 35-85% solidity
            if solidity < 0.35 or solidity > 0.85:
                contour_idx += 1
                continue
            
            # Calculate center point of the bounding rectangle
            center_x = x + w // 2
            center_y = y + h // 2
            
            # Add this contour as a candidate L marker with its properties
            l_candidates.append({
                'contour': contour,
                'center': (center_x, center_y),
                'area': area,
                'bbox': (x, y, w, h),
                'solidity': solidity
            })
            contour_idx += 1
        
        logger.info(f"L aday sayısı: {len(l_candidates)}")
        
        # If we don't have at least 4 candidates, use fallback method
        if len(l_candidates) < 4:
            logger.warning(f"Yeterli L işareti bulunamadı ({len(l_candidates)}/4), kağıt konturu kullanılacak")
            return self.find_paper_contour(image)
        
        # Define the four image corners where we expect to find L markers
        corners = [
            (0, 0),           # Top-left corner
            (width, 0),       # Top-right corner
            (width, height),  # Bottom-right corner
            (0, height)       # Bottom-left corner
        ]
        
        # List to store the final L marker points
        l_points = []
        # Set to track which candidates have already been assigned to a corner
        used_indices = set()
        
        # For each expected corner, find the nearest L marker candidate
        # Converted from for loop to while loop for refactoring
        corner_idx = 0
        while corner_idx < len(corners):
            corner = corners[corner_idx]
            # Initialize minimum distance to infinity
            min_dist = float('inf')
            best_idx = -1
            best_point = None
            
            # Search through all candidates to find the one closest to this corner
            # Converted from for loop to while loop for refactoring
            candidate_idx = 0
            while candidate_idx < len(l_candidates):
                # Skip candidates that have already been assigned
                if candidate_idx in used_indices:
                    candidate_idx += 1
                    continue
                
                candidate = l_candidates[candidate_idx]
                cx, cy = candidate['center']
                # Calculate Euclidean distance from candidate center to corner
                dist = np.sqrt((cx - corner[0])**2 + (cy - corner[1])**2)
                
                # Update best candidate if this one is closer
                if dist < min_dist:
                    min_dist = dist
                    best_idx = candidate_idx
                    best_point = candidate['center']
                
                candidate_idx += 1
            
            # If we found a candidate for this corner, add it to the list
            if best_point is not None:
                l_points.append(best_point)
                # Mark this candidate as used so it won't be assigned to another corner
                used_indices.add(best_idx)
            
            corner_idx += 1
        
        # If we successfully found 4 L markers, order them and return
        if len(l_points) == 4:
            # Draw debug visualization if debug mode is enabled
            if self.debug_mode:
                debug_img = image.copy()
                # Converted from for loop to while loop for refactoring
                point_idx = 0
                while point_idx < len(l_points):
                    pt = l_points[point_idx]
                    # Draw a green circle at each detected L marker location
                    cv2.circle(debug_img, pt, 20, (0, 255, 0), 3)
                    # Label each point with its index
                    cv2.putText(debug_img, str(point_idx), pt, cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
                    point_idx += 1
                self.save_debug('04_l_markers', debug_img)
            
            # Order the points and return as numpy array
            return self._order_points(np.array(l_points, dtype=np.float32))
        
        # If we couldn't find 4 points, fall back to paper contour detection
        logger.warning("4 köşe noktası bulunamadı")
        return self.find_paper_contour(image)

    def find_paper_contour(self, image):
        """
        Fallback method to find paper corners when L markers cannot be detected.
        Uses edge detection and contour analysis to find the paper boundary.
        
        Args:
            image: Input image in BGR format
            
        Returns:
            Four corner points as numpy array or None if detection fails
        """
        # Convert to grayscale for processing
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Apply Gaussian blur to reduce noise
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        # Apply Otsu thresholding (without inversion this time)
        # This creates a binary image where the paper should be white
        _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # Apply Canny edge detection to find paper boundaries
        # Lower threshold: 50, Upper threshold: 150
        # These values control edge sensitivity
        edges = cv2.Canny(thresh, 50, 150)
        
        # Create kernel for morphological operations
        kernel = np.ones((3, 3), np.uint8)
        # Dilate edges to connect broken edge segments
        # This helps form continuous contours around the paper
        edges = cv2.dilate(edges, kernel, iterations=2)
        
        # Find all external contours in the edge image
        contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        # If no contours found, return None
        if not contours:
            return None
        
        # Find the largest contour (should be the paper boundary)
        largest = max(contours, key=cv2.contourArea)
        
        # Approximate the contour to a polygon
        # Epsilon is the maximum distance from the original contour to the approximation
        # Set to 2% of the contour perimeter for reasonable accuracy
        epsilon = 0.02 * cv2.arcLength(largest, True)
        approx = cv2.approxPolyDP(largest, epsilon, True)
        
        # If the approximation has exactly 4 vertices, it's likely a rectangle
        if len(approx) == 4:
            # Reshape to (4, 2) format and order the points
            return self._order_points(approx.reshape(4, 2))
        
        # If we couldn't get 4 vertices, use the bounding rectangle instead
        # Get the bounding rectangle of the largest contour
        x, y, w, h = cv2.boundingRect(largest)
        # Create corner points from the bounding rectangle
        corners = np.array([
            [x, y],           # Top-left
            [x + w, y],       # Top-right
            [x + w, y + h],   # Bottom-right
            [x, y + h]        # Bottom-left
        ], dtype=np.float32)
        
        return corners

    def warp_perspective(self, image, corners):
        """
        Apply perspective transformation to correct for camera angle and paper orientation.
        Transforms the detected corners to a fixed output size, making the paper appear flat.
        
        Args:
            image: Input image in BGR format
            corners: Four corner points in order [top-left, top-right, bottom-right, bottom-left]
            
        Returns:
            Warped image with corrected perspective
        """
        # Define destination points for perspective transformation
        # These are the corners of the output image (fixed size)
        dst = np.array([
            [0, 0],                                    # Top-left
            [self.output_width - 1, 0],                # Top-right
            [self.output_width - 1, self.output_height - 1],  # Bottom-right
            [0, self.output_height - 1]               # Bottom-left
        ], dtype=np.float32)
        
        # Calculate the perspective transformation matrix
        # This matrix maps source corners to destination corners
        M = cv2.getPerspectiveTransform(corners, dst)
        
        # Apply the perspective transformation
        # This corrects for camera angle and makes the paper appear flat
        warped = cv2.warpPerspective(image, M, (self.output_width, self.output_height))
        
        # Save the warped image for debugging
        self.save_debug('05_warped', warped)
        
        return warped

    def preprocess_for_detection(self, image):
        """
        Preprocess the image for answer bubble detection.
        Applies contrast enhancement and adaptive thresholding to improve detection accuracy.
        
        Args:
            image: Input image (can be color or grayscale)
            
        Returns:
            Binary thresholded image ready for bubble detection
        """
        # Convert to grayscale if the image is in color
        if len(image.shape) == 3:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        else:
            # Already grayscale, just copy it
            gray = image.copy()
        
        # Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
        # This improves local contrast, making bubbles more distinguishable
        # clipLimit: 2.0 controls contrast enhancement strength
        # tileGridSize: (8, 8) divides image into 8x8 tiles for local processing
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(gray)
        self.save_debug('06_clahe', enhanced)
        
        # Apply adaptive thresholding
        # This converts the image to binary (black and white) based on local pixel intensity
        # ADAPTIVE_THRESH_GAUSSIAN_C: uses Gaussian-weighted sum of neighborhood
        # THRESH_BINARY_INV: inverts result (white becomes black, black becomes white)
        # Block size: 15 (neighborhood size for threshold calculation)
        # C: 4 (constant subtracted from mean)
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
        Detect answers from the warped (perspective-corrected) image.
        Uses fixed coordinate-based detection to read each answer bubble.
        
        Args:
            warped_image: Perspective-corrected image ready for detection
            
        Returns:
            Dictionary containing detected answers and overall confidence score
        """
        # Preprocess the image for bubble detection
        thresh = self.preprocess_for_detection(warped_image)
        
        # Get image dimensions
        height, width = thresh.shape
        
        # Calculate bubble radius in pixels based on percentage of image width
        bubble_radius = int(width * self.bubble_radius_percent / 100)
        
        # Dictionary to store answers for each question
        answers = {}
        # List to store confidence scores for each question
        confidences = []
        
        # Create debug image for visualization
        # Convert to BGR if needed for drawing colored rectangles
        if len(warped_image.shape) == 3:
            debug_img = warped_image.copy()
        else:
            debug_img = cv2.cvtColor(warped_image, cv2.COLOR_GRAY2BGR)
        
        # Process each question using while loop (converted from for loop)
        q_num = 1
        while q_num <= self.num_questions:
            # Convert question number to string for dictionary key
            q_str = str(q_num)
            
            # Skip if this question doesn't have defined coordinates
            if q_num not in self.choice_coordinates:
                answers[q_str] = ""
                confidences.append(0.0)
                q_num += 1
                continue
            
            # Get the coordinate mapping for this question
            choice_coords = self.choice_coordinates[q_num]
            # Dictionary to store blackness values for each choice
            choice_blackness = {}
            
            # Process each answer choice using while loop (converted from for loop)
            label_idx = 0
            while label_idx < len(self.choice_labels):
                choice_label = self.choice_labels[label_idx]
                
                # Skip if this choice doesn't have coordinates for this question
                if choice_label not in choice_coords:
                    label_idx += 1
                    continue
                
                # Get percentage coordinates for this choice
                x_percent, y_percent = choice_coords[choice_label]
                # Convert percentage coordinates to pixel coordinates
                pixel_x = int(x_percent * width / 100)
                pixel_y = int(y_percent * height / 100)
                
                # Clamp coordinates to ensure ROI stays within image bounds
                # This prevents array index errors at image edges
                pixel_x = max(bubble_radius, min(width - bubble_radius, pixel_x))
                pixel_y = max(bubble_radius, min(height - bubble_radius, pixel_y))
                
                # Calculate region of interest (ROI) boundaries
                # Extract a square region around the bubble center
                x1 = pixel_x - bubble_radius
                y1 = pixel_y - bubble_radius
                x2 = pixel_x + bubble_radius
                y2 = pixel_y + bubble_radius
                
                # Extract the region of interest from the thresholded image
                roi = thresh[y1:y2, x1:x2]
                
                # Process the ROI if it's not empty
                if roi.size > 0:
                    # Count white pixels (marked areas appear white in BINARY_INV threshold)
                    white_pixels = np.sum(roi == 255)
                    total_pixels = roi.size
                    # Calculate blackness ratio (percentage of marked area)
                    # Higher values indicate more filled bubble
                    blackness = white_pixels / total_pixels
                    
                    # Store the blackness value for this choice
                    choice_blackness[choice_label] = blackness
                    
                    # Choose color for debug visualization
                    # Green for filled bubbles, gray for empty ones
                    if blackness > self.FILL_THRESHOLD:
                        color = (0, 255, 0)
                    else:
                        color = (128, 128, 128)
                    # Draw rectangle around the bubble on debug image
                    cv2.rectangle(debug_img, (x1, y1), (x2, y2), color, 2)
                    # Add text label with blackness value
                    cv2.putText(debug_img, f'{choice_label}:{blackness:.2f}', 
                               (x1, y1 - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 0, 255), 1)
                
                label_idx += 1
            
            # Filter choices that exceed the fill threshold
            # Convert list comprehension to while loop for refactoring
            marked = []
            blackness_items = list(choice_blackness.items())
            item_idx = 0
            while item_idx < len(blackness_items):
                label, val = blackness_items[item_idx]
                if val > self.FILL_THRESHOLD:
                    marked.append((label, val))
                item_idx += 1
            
            # Decision logic based on number of marked choices
            if len(marked) == 0:
                # No choices marked - question is empty
                answers[q_str] = ""
                confidences.append(0.1)
                logger.info(f"Soru {q_str}: BOŞ (hiçbir şık >{self.FILL_THRESHOLD*100:.0f}%)")
                
            elif len(marked) == 1:
                # Single choice marked - this is the answer
                choice, blackness = marked[0]
                answers[q_str] = choice
                # Calculate confidence based on how much above threshold the blackness is
                # Confidence ranges from 0.5 to 1.0
                confidence = min((blackness - self.FILL_THRESHOLD) / 0.3 + 0.5, 1.0)
                confidences.append(confidence)
                logger.info(f"Soru {q_str}: {choice} (siyahlık: {blackness:.3f})")
                
            else:
                # Multiple choices marked - need to determine the best one
                # Sort by blackness value (highest first)
                marked.sort(key=lambda x: x[1], reverse=True)
                best_choice, best_blackness = marked[0]
                second_blackness = marked[1][1]
                
                # If the difference is large enough, accept the best choice
                # This handles cases where there's a clear primary mark with minor noise
                if best_blackness - second_blackness > 0.15:
                    answers[q_str] = best_choice
                    confidence = 0.6
                    confidences.append(confidence)
                    logger.info(f"Soru {q_str}: {best_choice} (çoklu ama fark yeterli: {best_blackness:.3f} vs {second_blackness:.3f})")
                else:
                    # True multiple marking - mark as invalid
                    answers[q_str] = "X"
                    confidences.append(0.3)
                    # Build string representation of all marked choices
                    # Convert list comprehension to while loop for refactoring
                    marked_str_parts = []
                    m_idx = 0
                    while m_idx < len(marked):
                        m = marked[m_idx]
                        marked_str_parts.append(f"{m[0]}({m[1]:.2f})")
                        m_idx += 1
                    marked_str = ', '.join(marked_str_parts)
                    logger.info(f"Soru {q_str}: ÇOKLU İŞARET - {marked_str}")
            
            q_num += 1
        
        # Save the final detection result image for debugging
        self.save_debug('08_detection_result', debug_img)
        
        # Calculate average confidence across all questions
        if confidences:
            avg_confidence = sum(confidences) / len(confidences)
        else:
            avg_confidence = 0
        
        # Return results dictionary
        return {
            "answers": answers,
            "confidence": round(avg_confidence, 2)
        }

    def process(self, base64_image, debug=False):
        """
        Main processing function that orchestrates the entire OMR pipeline.
        
        Processing steps:
        1. Load image from base64 string
        2. Detect L markers or paper corners
        3. Apply perspective correction
        4. Detect answers from bubbles
        
        Args:
            base64_image: Base64 encoded image string
            debug: Boolean flag to enable debug mode (saves intermediate images)
            
        Returns:
            Dictionary containing:
                - success: Boolean indicating if processing succeeded
                - answers: Dictionary mapping question numbers to answers
                - confidence: Overall confidence score (0.0 to 1.0)
                - error: Error message if processing failed
        """
        try:
            # Enable or disable debug mode based on parameter
            self.set_debug_mode(debug)
            logger.info(f"OMR işleme başladı. Soru sayısı: {self.num_questions}")
            
            # Step 1: Load and decode the image from base64 string
            image = self.load_image_from_base64(base64_image)
            logger.info(f"Görüntü boyutu: {image.shape}")
            # Save original image for debugging
            self.save_debug('00_original', image)
            
            # Step 2: Find L markers or paper corners for alignment
            corners = self.find_l_markers(image)
            
            # If corners cannot be detected, return error
            if corners is None:
                return {
                    "success": False,
                    "error": "Kağıt köşeleri tespit edilemedi. Kağıdı tam çerçeve içine alın.",
                    "answers": {},
                    "confidence": 0.0
                }
            
            # Step 3: Apply perspective correction to make paper flat
            warped = self.warp_perspective(image, corners)
            logger.info("Perspektif düzeltme başarılı")
            
            # Step 4: Detect answers from the corrected image
            result = self.detect_answers(warped)
            
            # Log the final results
            logger.info(f"Sonuç: {result['answers']}, Güven: {result['confidence']}")
            
            # Return successful result
            return {
                "success": True,
                "answers": result["answers"],
                "confidence": result["confidence"]
            }
            
        except Exception as e:
            # Handle any exceptions that occur during processing
            error_msg = f"OMR işleme hatası: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return {
                "success": False,
                "error": error_msg,
                "answers": {},
                "confidence": 0.0
            }


# Main execution block for testing
if __name__ == "__main__":
    # Configure logging level
    logging.basicConfig(level=logging.INFO)
    # Create processor instance with default settings
    processor = OMRProcessor(num_questions=5)
    # Print processor information
    print("OMR Processor v2 hazır")
    print(f"Soru sayısı: {processor.num_questions}")
    print(f"Şık sayısı: {processor.num_choices}")
    print(f"Çıktı boyutu: {processor.output_width}x{processor.output_height}")
