import React, { useContext } from 'react';
import { TextInput, StyleSheet, View, Text } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';

const Input = ({ 
  label, 
  value, 
  onChangeText, 
  placeholder, 
  secureTextEntry = false,
  keyboardType = 'default',
  error,
  accessibilityLabel,
  accessibilityHint,
  ...props 
}) => {
  const { colors } = useContext(ThemeContext);

  const dynamicStyles = StyleSheet.create({
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 16,
      paddingVertical: 12,
      fontSize: 16,
      backgroundColor: colors.card,
      color: colors.text,
      minHeight: 48, // WCAG minimum touch target
    },
    inputError: {
      borderColor: colors.error,
    },
    errorText: {
      color: colors.error,
      fontSize: 12,
      marginTop: 4,
    },
  });

  return (
    <View style={styles.container}>
      {label && (
        <Text 
          style={dynamicStyles.label}
          accessible={true}
          accessibilityRole="text"
        >
          {label}
        </Text>
      )}
      <TextInput
        style={[dynamicStyles.input, error && dynamicStyles.inputError]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        placeholderTextColor={colors.textTertiary}
        accessible={true}
        accessibilityRole="textbox"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{
          invalid: !!error,
        }}
        {...props}
      />
      {error && (
        <Text 
          style={dynamicStyles.errorText}
          accessible={true}
          accessibilityRole="alert"
        >
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
});

export default Input;
