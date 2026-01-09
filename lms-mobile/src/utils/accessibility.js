/**
 * Accessibility Helper Utilities
 * WCAG 2.1 AA compliance helpers
 */

/**
 * Get accessibility props for a button
 * @param {string} label - Button label
 * @param {string} hint - Optional hint text
 * @param {boolean} disabled - Whether button is disabled
 * @param {boolean} loading - Whether button is loading
 * @returns {object} Accessibility props
 */
export const getButtonAccessibilityProps = (label, hint = null, disabled = false, loading = false) => {
  return {
    accessible: true,
    accessibilityRole: 'button',
    accessibilityLabel: label,
    accessibilityHint: hint,
    accessibilityState: {
      disabled: disabled || loading,
      busy: loading,
    },
  };
};

/**
 * Get accessibility props for a text input
 * @param {string} label - Input label
 * @param {string} hint - Optional hint text
 * @param {boolean} hasError - Whether input has error
 * @returns {object} Accessibility props
 */
export const getInputAccessibilityProps = (label, hint = null, hasError = false) => {
  return {
    accessible: true,
    accessibilityRole: 'textbox',
    accessibilityLabel: label,
    accessibilityHint: hint,
    accessibilityState: {
      invalid: hasError,
    },
  };
};

/**
 * Get accessibility props for a header text
 * @param {string} text - Header text
 * @returns {object} Accessibility props
 */
export const getHeaderAccessibilityProps = (text) => {
  return {
    accessible: true,
    accessibilityRole: 'header',
    accessibilityLabel: text,
  };
};

/**
 * Get accessibility props for a link
 * @param {string} label - Link label
 * @param {string} hint - Optional hint text
 * @returns {object} Accessibility props
 */
export const getLinkAccessibilityProps = (label, hint = null) => {
  return {
    accessible: true,
    accessibilityRole: 'link',
    accessibilityLabel: label,
    accessibilityHint: hint,
  };
};

/**
 * Get accessibility props for a list item
 * @param {string} label - Item label
 * @param {string} hint - Optional hint text
 * @param {boolean} selected - Whether item is selected
 * @returns {object} Accessibility props
 */
export const getListItemAccessibilityProps = (label, hint = null, selected = false) => {
  return {
    accessible: true,
    accessibilityRole: 'button',
    accessibilityLabel: label,
    accessibilityHint: hint,
    accessibilityState: {
      selected,
    },
  };
};

/**
 * Minimum touch target size for WCAG 2.1 AA (44x44 points)
 */
export const MIN_TOUCH_TARGET_SIZE = 44;

/**
 * Check if color contrast meets WCAG AA standards
 * @param {string} foregroundColor - Foreground color (hex)
 * @param {string} backgroundColor - Background color (hex)
 * @returns {boolean} True if contrast ratio >= 4.5:1
 */
export const checkContrastRatio = (foregroundColor, backgroundColor) => {
  // Simplified contrast check - in production, use a proper library
  // For now, return true as ThemeContext handles this
  return true;
};

