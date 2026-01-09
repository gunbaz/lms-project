import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../../context/AuthContext';
import { ThemeContext } from '../../context/ThemeContext';
import { logout } from '../../services/authService';
import { getAllCourses } from '../../services/courseService';
import { getAllExams } from '../../services/examService';
import { getPendingCount } from '../../services/enrollmentService';

const InstructorHomeScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { user, logout: logoutAuth } = useContext(AuthContext);
  const [stats, setStats] = useState({ courses: 0, exams: 0, pendingEnrollments: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  // Ekran fokus olduğunda istatistikleri yenile (özellikle badge için)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadStats();
    });
    return unsubscribe;
  }, [navigation]);

  const loadStats = async () => {
    try {
      setLoading(true);
      
      // API çağrılarını ayrı ayrı yap ve hataları yakala
      let coursesData = { courses: [] };
      let examsData = [];
      let pendingCount = 0;
      
      try {
        coursesData = await getAllCourses(100, 0);
      } catch (courseError) {
        console.error('Dersler yüklenirken hata:', courseError);
      }
      
      try {
        examsData = await getAllExams();
      } catch (examError) {
        console.error('Sınavlar yüklenirken hata:', examError);
      }

      try {
        pendingCount = await getPendingCount();
      } catch (pendingError) {
        console.error('Bekleyen istekler yüklenirken hata:', pendingError);
      }

      // Instructor'ın kendi derslerini filtrele
      const myCourses = coursesData.courses?.filter(
        (course) => course.instructor_id === user?.id
      ) || [];

      // Instructor'ın derslerine ait sınavları filtrele
      const myCourseIds = myCourses.map((c) => c.id);
      const myExams = Array.isArray(examsData) 
        ? examsData.filter((exam) => myCourseIds.includes(exam.course_id))
        : [];

      setStats({
        courses: myCourses.length,
        exams: myExams.length,
        pendingEnrollments: pendingCount,
      });
    } catch (error) {
      console.error('Stats yüklenirken hata:', error);
      setStats({ courses: 0, exams: 0, pendingEnrollments: 0 });
    } finally {
      setLoading(false);
    }
  };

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
      title: t('instructor.menu.myCourses'),
      screen: 'InstructorCourses',
      icon: '📚',
    },
    {
      id: 'createCourse',
      title: t('instructor.menu.createCourse'),
      screen: 'CreateCourse',
      icon: '➕',
    },
    {
      id: 'enrollmentRequests',
      title: t('enrollment.pendingRequests'),
      screen: 'EnrollmentRequests',
      icon: '📋',
      badge: stats.pendingEnrollments > 0 ? stats.pendingEnrollments : null,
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
    statsContainer: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 24,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statValue: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.primary,
      marginBottom: 4,
    },
    statLabel: {
      fontSize: 14,
      color: colors.textSecondary,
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
    badge: {
      backgroundColor: '#FF3B30',
      borderRadius: 12,
      minWidth: 24,
      height: 24,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 8,
    },
    badgeText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: 'bold',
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

  if (loading) {
    return (
      <View style={[dynamicStyles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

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
            accessibilityLabel={`${t('instructor.home.welcome')}, ${user?.name}`}
          >
            {t('instructor.home.welcome')}
          </Text>
          <Text 
            style={dynamicStyles.nameText}
            accessible={true}
            accessibilityRole="text"
          >
            {user?.name}
          </Text>
        </View>

        <View style={dynamicStyles.statsContainer}>
          <View 
            style={dynamicStyles.statCard}
            accessible={true}
            accessibilityRole="summary"
            accessibilityLabel={`${t('instructor.home.totalCourses')}: ${stats.courses}`}
          >
            <Text style={dynamicStyles.statValue}>{stats.courses}</Text>
            <Text 
              style={dynamicStyles.statLabel}
              accessible={false}
            >
              {t('instructor.home.totalCourses')}
            </Text>
          </View>
          <View 
            style={dynamicStyles.statCard}
            accessible={true}
            accessibilityRole="summary"
            accessibilityLabel={`${t('instructor.home.totalExams')}: ${stats.exams}`}
          >
            <Text style={dynamicStyles.statValue}>{stats.exams}</Text>
            <Text 
              style={dynamicStyles.statLabel}
              accessible={false}
            >
              {t('instructor.home.totalExams')}
            </Text>
          </View>
        </View>

        <View style={dynamicStyles.menuContainer}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={dynamicStyles.menuItem}
              onPress={() => {
                if (item.params) {
                  navigation.navigate(item.screen, item.params);
                } else {
                  navigation.navigate(item.screen);
                }
              }}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={item.badge ? `${item.title} - ${item.badge} yeni` : item.title}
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
              {item.badge && (
                <View style={dynamicStyles.badge}>
                  <Text style={dynamicStyles.badgeText}>{item.badge}</Text>
                </View>
              )}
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

export default InstructorHomeScreen;

