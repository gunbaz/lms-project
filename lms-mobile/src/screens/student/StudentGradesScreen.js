import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { getGrades } from '../../services/studentService';

const StudentGradesScreen = () => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [grades, setGrades] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGrades();
  }, []);

  const loadGrades = async () => {
    try {
      setLoading(true);
      const data = await getGrades();
      setGrades(data);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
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
      courseTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 8,
      },
      averageContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
      },
      averageLabel: {
        fontSize: 14,
        color: colors.textSecondary,
      },
      averageValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.primary,
      },
      semesterYear: {
        fontSize: 12,
        color: colors.textTertiary,
        marginTop: 4,
      },
    });

    return (
      <View style={dynamicStyles.item}>
        <Text style={dynamicStyles.courseTitle}>{item.courseTitle}</Text>
        {item.semester && item.year && (
          <Text style={dynamicStyles.semesterYear}>
            {item.semester} {item.year}
          </Text>
        )}
        <View style={dynamicStyles.averageContainer}>
          <Text style={dynamicStyles.averageLabel}>
            {t('student.grades.courseAverage')}:
          </Text>
          <Text style={dynamicStyles.averageValue}>
            {item.courseAverage !== null
              ? `${item.courseAverage.toFixed(2)}%`
              : t('student.grades.noAverage')}
          </Text>
        </View>
      </View>
    );
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      backgroundColor: colors.card,
      padding: 24,
      marginBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    overallAverageLabel: {
      fontSize: 16,
      color: colors.textSecondary,
      marginBottom: 8,
      textAlign: 'center',
    },
    overallAverageValue: {
      fontSize: 48,
      fontWeight: 'bold',
      color: colors.primary,
      textAlign: 'center',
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
      {grades && (
        <>
          <View style={dynamicStyles.header}>
            <Text style={dynamicStyles.overallAverageLabel}>
              {t('student.grades.overallAverage')}
            </Text>
            <Text style={dynamicStyles.overallAverageValue}>
              {grades.overallAverage !== null
                ? `${grades.overallAverage.toFixed(2)}%`
                : '---'}
            </Text>
          </View>

          <FlatList
            data={grades.courses || []}
            renderItem={renderCourseItem}
            keyExtractor={(item) => item.courseId}
            contentContainerStyle={dynamicStyles.list}
            ListEmptyComponent={
              <View style={dynamicStyles.empty}>
                <Text style={dynamicStyles.emptyText}>
                  {t('student.grades.noGrades')}
                </Text>
              </View>
            }
          />
        </>
      )}
    </View>
  );
};

export default StudentGradesScreen;

