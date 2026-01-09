import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { getWeeks, initWeeks } from '../services/weekService';

const CourseWeeksScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const { courseId, courseName } = route.params;
  const [weeks, setWeeks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWeeks();
  }, [courseId]);

  const loadWeeks = async () => {
    try {
      setLoading(true);
      // Backend otomatik olarak hafta yoksa oluşturuyor
      const weeksData = await getWeeks(courseId);
      setWeeks(weeksData);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWeeks();
    setRefreshing(false);
  };

  const handleWeekPress = (week) => {
    navigation.navigate('WeekDetail', { weekId: week.id, weekNumber: week.week_number, courseId, courseName });
  };

  const renderWeekItem = ({ item }) => {
    const dynamicStyles = StyleSheet.create({
      weekCard: {
        backgroundColor: colors.card,
        borderRadius: 12,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      },
      weekTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 8,
      },
      weekNumber: {
        fontSize: 14,
        color: colors.textSecondary,
      },
    });

    return (
      <TouchableOpacity
        style={dynamicStyles.weekCard}
        onPress={() => handleWeekPress(item)}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${item.title} - ${t('weeks.viewDetails')}`}
      >
        <Text style={dynamicStyles.weekTitle}>{item.title}</Text>
        <Text style={dynamicStyles.weekNumber}>
          {t('weeks.week')} {item.week_number}
        </Text>
      </TouchableOpacity>
    );
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
    },
    header: {
      marginBottom: 20,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 8,
    },
    headerSubtitle: {
      fontSize: 16,
      color: colors.textSecondary,
    },
    empty: {
      padding: 32,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: 16,
      color: colors.textSecondary,
      textAlign: 'center',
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
    <View style={dynamicStyles.container}>
      <View style={dynamicStyles.content}>
        <View style={dynamicStyles.header}>
          <Text style={dynamicStyles.headerTitle}>{t('weeks.title')}</Text>
          <Text style={dynamicStyles.headerSubtitle}>
            {weeks.length} {t('weeks.weeksTotal')}
          </Text>
        </View>
      </View>

      <FlatList
        data={weeks}
        renderItem={renderWeekItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={dynamicStyles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={dynamicStyles.empty}>
            <Text style={dynamicStyles.emptyText}>{t('weeks.noWeeks')}</Text>
          </View>
        }
      />
    </View>
  );
};

export default CourseWeeksScreen;

