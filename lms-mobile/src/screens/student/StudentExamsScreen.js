import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { getExams } from '../../services/studentService';

const StudentExamsScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    try {
      setLoading(true);
      const data = await getExams();
      setExams(data.exams || []);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
  };

  const renderExamItem = ({ item }) => {
    const scorePercentage = item.maxScore > 0
      ? ((item.score / item.maxScore) * 100).toFixed(1)
      : 0;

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
      courseTitle: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 8,
      },
      scoreContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      score: {
        fontSize: 20,
        fontWeight: 'bold',
        color: item.score !== null ? colors.primary : colors.textSecondary,
      },
      maxScore: {
        fontSize: 14,
        color: colors.textSecondary,
      },
      date: {
        fontSize: 12,
        color: colors.textTertiary,
        marginTop: 4,
      },
    });

    return (
      <View style={dynamicStyles.item}>
        <Text style={dynamicStyles.title}>{item.examTitle}</Text>
        <Text style={dynamicStyles.courseTitle}>{item.courseTitle}</Text>
        <View style={dynamicStyles.scoreContainer}>
          <View>
            {item.score !== null ? (
              <>
                <Text style={dynamicStyles.score}>
                  {item.score.toFixed(2)} / {item.maxScore}
                </Text>
                <Text style={dynamicStyles.date}>
                  {scorePercentage}%
                </Text>
              </>
            ) : (
              <Text style={dynamicStyles.score}>
                {t('student.exams.noScore')}
              </Text>
            )}
          </View>
        </View>
        {item.date && (
          <Text style={dynamicStyles.date}>
            {new Date(item.date).toLocaleDateString()}
          </Text>
        )}
      </View>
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
    gradesButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 16,
      marginHorizontal: 16,
      marginTop: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    gradesButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#fff',
      marginLeft: 8,
    },
    gradesIcon: {
      fontSize: 20,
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
      <TouchableOpacity
        style={dynamicStyles.gradesButton}
        onPress={() => navigation.navigate('StudentGrades')}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={t('menu.myGrades')}
      >
        <Text style={dynamicStyles.gradesIcon}>📊</Text>
        <Text style={dynamicStyles.gradesButtonText}>{t('menu.myGrades')}</Text>
      </TouchableOpacity>
      <FlatList
        data={exams}
        renderItem={renderExamItem}
        keyExtractor={(item) => item.resultId}
        contentContainerStyle={dynamicStyles.list}
        ListEmptyComponent={
          <View style={dynamicStyles.empty}>
            <Text style={dynamicStyles.emptyText}>
              {t('student.exams.noExams')}
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default StudentExamsScreen;

