import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { register } from '../services/authService';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import Input from '../components/Input';
import Button from '../components/Button';

const RegisterScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('student');
  const [loading, setLoading] = useState(false);
  const { login: setAuth } = useContext(AuthContext);

  const handleRegister = async () => {
    if (!email || !password || !name) {
      Alert.alert(t('common.error'), t('auth.fillAllFields'));
      return;
    }

    if (password.length < 6) {
      Alert.alert(t('common.error'), t('auth.passwordTooShort'));
      return;
    }

    setLoading(true);
    try {
      const { token, user } = await register(email, password, name, role);
      setAuth(token, user);
    } catch (error) {
      Alert.alert(t('auth.registerError'), error);
    } finally {
      setLoading(false);
    }
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      width: '100%',
    },
    title: {
      fontSize: 32,
      fontWeight: 'bold',
      color: colors.text,
      textAlign: 'center',
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: 32,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    roleButton: {
      flex: 1,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    roleButtonActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    roleButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
    },
    roleButtonTextActive: {
      color: '#fff',
    },
    loginLink: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 20,
    },
    loginText: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    loginLinkText: {
      fontSize: 14,
      color: colors.primary,
      fontWeight: '600',
    },
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={dynamicStyles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={dynamicStyles.content}>
          <Text 
            style={dynamicStyles.title}
            accessible={true}
            accessibilityRole="header"
            accessibilityLabel={t('auth.registerTitle')}
          >
            {t('auth.registerTitle')}
          </Text>
          <Text 
            style={dynamicStyles.subtitle}
            accessible={true}
            accessibilityRole="text"
          >
            {t('auth.registerSubtitle')}
          </Text>

          <View style={styles.form}>
            <Input
              label={t('auth.name')}
              value={name}
              onChangeText={setName}
              placeholder={t('auth.namePlaceholder')}
              accessibilityLabel={t('auth.name')}
              accessibilityHint={t('auth.namePlaceholder')}
            />

            <Input
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth.emailPlaceholder')}
              keyboardType="email-address"
              autoCapitalize="none"
              accessibilityLabel={t('auth.email')}
              accessibilityHint={t('auth.emailPlaceholder')}
            />

            <Input
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.passwordMinLength')}
              secureTextEntry
              accessibilityLabel={t('auth.password')}
              accessibilityHint={t('auth.passwordMinLength')}
            />

            <View style={styles.roleContainer}>
              <Text 
                style={dynamicStyles.label}
                accessible={true}
                accessibilityRole="text"
              >
                {t('roles.role')}
              </Text>
              <View style={styles.roleButtons}>
                <TouchableOpacity
                  style={[
                    dynamicStyles.roleButton,
                    role === 'student' && dynamicStyles.roleButtonActive,
                  ]}
                  onPress={() => setRole('student')}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('roles.role')}: ${t('roles.student')}`}
                  accessibilityState={{ selected: role === 'student' }}
                  accessibilityHint={t('roles.student')}
                >
                  <Text
                    style={[
                      dynamicStyles.roleButtonText,
                      role === 'student' && dynamicStyles.roleButtonTextActive,
                    ]}
                  >
                    {t('roles.student')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    dynamicStyles.roleButton,
                    role === 'instructor' && dynamicStyles.roleButtonActive,
                  ]}
                  onPress={() => setRole('instructor')}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('roles.role')}: ${t('roles.instructor')}`}
                  accessibilityState={{ selected: role === 'instructor' }}
                  accessibilityHint={t('roles.instructor')}
                >
                  <Text
                    style={[
                      dynamicStyles.roleButtonText,
                      role === 'instructor' && dynamicStyles.roleButtonTextActive,
                    ]}
                  >
                    {t('roles.instructor')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <Button
              title={t('auth.register')}
              onPress={handleRegister}
              loading={loading}
              accessibilityLabel={t('auth.register')}
              accessibilityHint={t('auth.registerSubtitle')}
            />

            <View style={dynamicStyles.loginLink}>
              <Text 
                style={dynamicStyles.loginText}
                accessible={true}
                accessibilityRole="text"
              >
                {t('auth.hasAccount')}{' '}
              </Text>
              <Text
                style={dynamicStyles.loginLinkText}
                onPress={() => navigation.goBack()}
                accessible={true}
                accessibilityRole="link"
                accessibilityLabel={t('auth.login')}
                accessibilityHint={t('auth.loginSubtitle')}
              >
                {t('auth.login')}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  form: {
    width: '100%',
  },
  roleContainer: {
    marginBottom: 16,
  },
  roleButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});

export default RegisterScreen;
