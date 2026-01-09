import React, { useContext } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { logout } from '../services/authService';
import Button from '../components/Button';

const HomeScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { user, logout: logoutAuth } = useContext(AuthContext);

  const handleLogout = async () => {
    Alert.alert(
      t('home.logoutTitle'),
      t('home.logoutConfirm'),
      [
        {
          text: t('common.cancel'),
          style: 'cancel',
        },
        {
          text: t('home.logout'),
          style: 'destructive',
          onPress: async () => {
            await logout();
            logoutAuth();
          },
        },
      ]
    );
  };

  const getRoleText = () => {
    if (user?.role === 'student') return t('roles.student');
    if (user?.role === 'instructor') return t('roles.instructor');
    return t('roles.admin');
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      padding: 20,
    },
    welcomeText: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 8,
    },
    nameText: {
      fontSize: 20,
      color: colors.primary,
      fontWeight: '600',
      marginBottom: 4,
    },
    roleText: {
      fontSize: 16,
      color: colors.textSecondary,
      marginBottom: 8,
    },
    emailText: {
      fontSize: 14,
      color: colors.textTertiary,
    },
  });

  return (
    <View 
      style={dynamicStyles.container}
      accessible={false}
      accessibilityRole="none"
    >
      <View style={styles.content}>
        <Text 
          style={dynamicStyles.welcomeText}
          accessible={true}
          accessibilityRole="header"
          accessibilityLabel={`${t('home.welcome')}, ${user?.name}`}
        >
          {t('home.welcome')}
        </Text>
        <Text 
          style={dynamicStyles.nameText}
          accessible={true}
          accessibilityRole="text"
        >
          {user?.name}
        </Text>
        <Text 
          style={dynamicStyles.roleText}
          accessible={true}
          accessibilityRole="text"
        >
          {getRoleText()}
        </Text>
        <Text 
          style={dynamicStyles.emailText}
          accessible={true}
          accessibilityRole="text"
        >
          {user?.email}
        </Text>
      </View>

      <View style={styles.actions}>
        {user?.role === 'admin' && (
          <>
            <Button
              title={t('home.scanOptical')}
              onPress={() => navigation.navigate('Scanner')}
              style={styles.scanButton}
              accessibilityLabel={t('home.scanOptical')}
              accessibilityHint={t('scanner.title')}
            />
            <Button
              title={t('home.myExams')}
              onPress={() => {
                Alert.alert(t('common.info'), t('exams.examsComingSoon'));
              }}
              style={styles.examsButton}
              accessibilityLabel={t('home.myExams')}
              accessibilityHint={t('exams.examsComingSoon')}
            />
            <Button
              title={t('home.settings')}
              onPress={() => navigation.navigate('Settings')}
              style={styles.settingsButton}
              accessibilityLabel={t('home.settings')}
              accessibilityHint={t('settings.title')}
            />
          </>
        )}

        <Button
          title={t('home.logout')}
          onPress={handleLogout}
          style={styles.logoutButton}
          accessibilityLabel={t('home.logout')}
          accessibilityHint={t('home.logoutConfirm')}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actions: {
    gap: 12,
  },
  scanButton: {
    backgroundColor: '#34C759',
  },
  examsButton: {
    backgroundColor: '#007AFF',
  },
  settingsButton: {
    backgroundColor: '#5856D6',
  },
  logoutButton: {
    backgroundColor: '#ff3b30',
  },
});

export default HomeScreen;
