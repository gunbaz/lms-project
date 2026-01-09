import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { AuthContext } from '../../context/AuthContext';
import { getAllCourses } from '../../services/courseService';

const InstructorCoursesScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const data = await getAllCourses(100, 0);
      // Instructor'ın kendi derslerini filtrele
      const myCourses = data.courses?.filter(
        (course) => course.instructor_id === user?.id
      ) || [];
      setCourses(myCourses);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCourses();
    setRefreshing(false);
  };

  const handleCoursePress = (course) => {
    navigation.navigate('CourseDetail', { courseId: course.id });
  };

  const renderCourseItem = ({ item }) => {
    const dynamicStyles = StyleSheet.create({
      item: {
        backgroundColor: colors.card,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.border,
      },
      title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 8,
      },
      description: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 8,
      },
      date: {
        fontSize: 12,
        color: colors.textTertiary,
      },
    });

    return (
      <TouchableOpacity
        style={dynamicStyles.item}
        onPress={() => handleCoursePress(item)}
        activeOpacity={0.7}
      >
        <Text style={dynamicStyles.title}>{item.title}</Text>
        {item.description && (
          <Text style={dynamicStyles.description} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <Text style={dynamicStyles.date}>
          {new Date(item.created_at).toLocaleDateString('tr-TR')}
        </Text>
      </TouchableOpacity>
    );
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    list: {
      padding: 16,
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
      <FlatList
        data={courses}
        renderItem={renderCourseItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={dynamicStyles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={dynamicStyles.empty}>
            <Text style={dynamicStyles.emptyText}>
              {t('instructor.courses.noCourses')}
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default InstructorCoursesScreen;

