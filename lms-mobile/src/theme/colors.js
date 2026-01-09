export const lightColors = {
  background: '#f5f5f5',
  card: '#ffffff',
  text: '#333333',
  textSecondary: '#666666',
  textTertiary: '#999999',
  primary: '#007AFF',
  border: '#e0e0e0',
  error: '#ff3b30',
  success: '#34C759',
  warning: '#FF9500',
};

export const darkColors = {
  background: '#121212',
  card: '#1e1e1e',
  text: '#ffffff',
  textSecondary: '#b0b0b0',
  textTertiary: '#808080',
  primary: '#0A84FF',
  border: '#333333',
  error: '#ff453a',
  success: '#30d158',
  warning: '#ff9f0a',
};

export const getColors = (isDark) => {
  return isDark ? darkColors : lightColors;
};

