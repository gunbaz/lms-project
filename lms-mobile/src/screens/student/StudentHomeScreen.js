import React, { useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../../context/AuthContext';
import { ThemeContext } from '../../context/ThemeContext';
import { logout } from '../../services/authService';

const StudentHomeScreen = ({ navigation }) => {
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

  const menuItems = [
    {
      id: 'courses',
      title: t('menu.myCourses'),
      screen: 'StudentCourses',
      icon: '📚',
    },
    {
      id: 'enrollment',
      title: t('enrollment.browseCoures'),
      screen: 'CourseEnrollment',
      icon: '🎓',
    },
    {
      id: 'profile',
      title: t('menu.myProfile'),
      screen: 'StudentProfile',
      icon: '👤',
    },
    {
      id: 'settings',
      title: t('home.settings'),
      screen: 'Settings',
      icon: '⚙️',
    },
  ];

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 20,
    },
    welcomeContainer: {
      marginBottom: 32,
    },
    welcomeText: {
      fontSize: 28,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 8,
    },
    nameText: {
      fontSize: 22,
      color: colors.primary,
      fontWeight: '600',
    },
    menuContainer: {
      gap: 12,
    },
    menuItem: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 20,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    menuIcon: {
      fontSize: 28,
      marginRight: 16,
    },
    menuText: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      flex: 1,
    },
    logoutButton: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 20,
      marginTop: 20,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#ff3b30',
    },
    logoutText: {
      fontSize: 18,
      fontWeight: '600',
      color: '#ff3b30',
    },
  });

  return (
    <ScrollView 
      style={dynamicStyles.container}
      accessible={false}
      accessibilityRole="none"
    >
      <View style={dynamicStyles.content}>
        <View style={dynamicStyles.welcomeContainer}>
          <Text 
            style={dynamicStyles.welcomeText}
            accessible={true}
            accessibilityRole="header"
            accessibilityLabel={`${t('student.home.welcome')}, ${user?.name}`}
          >
            {t('student.home.welcome')}
          </Text>
          <Text 
            style={dynamicStyles.nameText}
            accessible={true}
            accessibilityRole="text"
          >
            {user?.name}
          </Text>
        </View>

        <View style={dynamicStyles.menuContainer}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={dynamicStyles.menuItem}
              onPress={() => navigation.navigate(item.screen)}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              accessibilityHint={`${item.title} ekranına git`}
            >
              <Text 
                style={dynamicStyles.menuIcon}
                accessible={false}
              >
                {item.icon}
              </Text>
              <Text 
                style={dynamicStyles.menuText}
                accessible={false}
              >
                {item.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={dynamicStyles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('home.logout')}
          accessibilityHint={t('home.logoutConfirm')}
        >
          <Text style={dynamicStyles.logoutText}>{t('home.logout')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default StudentHomeScreen;

