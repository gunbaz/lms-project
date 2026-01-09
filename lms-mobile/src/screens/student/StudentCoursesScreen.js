import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { getCourses } from '../../services/studentService';

const StudentCoursesScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSemester, setSelectedSemester] = useState(null);
  const [selectedYear, setSelectedYear] = useState(null);

  useEffect(() => {
    loadCourses();
  }, [selectedSemester, selectedYear]);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const data = await getCourses(selectedSemester || undefined, selectedYear || undefined);
      setCourses(data.courses || []);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
  };

  const semesters = [
    { value: null, label: t('student.courses.allSemesters') },
    { value: 'Güz', label: t('student.courses.fall') },
    { value: 'Bahar', label: t('student.courses.spring') },
    { value: 'Yaz', label: t('student.courses.summer') },
  ];

  const years = [
    { value: null, label: t('student.courses.allYears') },
    { value: 2024, label: '2024' },
    { value: 2023, label: '2023' },
    { value: 2022, label: '2022' },
  ];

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
      instructor: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 4,
      },
      semesterYear: {
        fontSize: 12,
        color: colors.textTertiary,
      },
    });

    return (
      <TouchableOpacity
        style={dynamicStyles.item}
        onPress={() => navigation.navigate('CourseDetail', { courseId: item.id })}
        activeOpacity={0.7}
      >
        <Text style={dynamicStyles.title}>{item.title}</Text>
        <Text style={dynamicStyles.instructor}>
          {t('student.courses.instructor')}: {item.instructor_name}
        </Text>
        {item.semester && item.year && (
          <Text style={dynamicStyles.semesterYear}>
            {item.semester} {item.year}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    filters: {
      padding: 16,
      paddingBottom: 8,
    },
    filterButton: {
      backgroundColor: colors.card,
      borderRadius: 8,
      paddingVertical: 12,
      paddingHorizontal: 16,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      marginRight: 8,
    },
    filterButtonSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterText: {
      fontSize: 14,
      color: colors.text,
      fontWeight: '600',
    },
    filterTextSelected: {
      color: '#fff',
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={dynamicStyles.filters}>
        {semesters.map((semester) => (
          <TouchableOpacity
            key={semester.value || 'all'}
            style={[
              dynamicStyles.filterButton,
              selectedSemester === semester.value && dynamicStyles.filterButtonSelected,
            ]}
            onPress={() => setSelectedSemester(semester.value)}
          >
            <Text
              style={[
                dynamicStyles.filterText,
                selectedSemester === semester.value && dynamicStyles.filterTextSelected,
              ]}
            >
              {semester.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={courses}
        renderItem={renderCourseItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={dynamicStyles.list}
        ListEmptyComponent={
          <View style={dynamicStyles.empty}>
            <Text style={dynamicStyles.emptyText}>
              {t('student.courses.noCourses')}
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default StudentCoursesScreen;

