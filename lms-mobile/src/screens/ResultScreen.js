import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Picker } from '@react-native-picker/picker';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { submitResults, getAllExams } from '../services/omrService';
import Button from '../components/Button';

const ResultScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { answers: routeAnswers, confidence } = route.params || {};
  const { user } = useContext(AuthContext);
  
  const [answers, setAnswers] = useState(routeAnswers || {});
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    try {
      setLoading(true);
      const examsList = await getAllExams();
      setExams(examsList);
      
      if (examsList.length > 0) {
        setSelectedExamId(examsList[0].id);
      }
    } catch (error) {
      Alert.alert(t('common.error'), typeof error === 'string' ? error : t('result.saveError'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedExamId) {
      Alert.alert(t('common.error'), t('result.selectExam'));
      return;
    }

    const answeredCount = Object.values(answers).filter(a => a && a !== null).length;
    if (answeredCount === 0) {
      Alert.alert(t('common.error'), t('result.noAnswers'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.save'), onPress: () => submitResultsToBackend() },
      ]);
      return;
    }

    submitResultsToBackend();
  };

  const submitResultsToBackend = async () => {
    try {
      setSubmitting(true);

      const result = await submitResults(selectedExamId, answers);

      Alert.alert(
        t('result.saveSuccess'),
        t('result.saveSuccessMessage'),
        [
          {
            text: t('common.ok'),
            onPress: () => {
              navigation.navigate('Home');
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        t('common.error'),
        typeof error === 'string' ? error : t('result.saveError')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getAnswerDisplay = (answer) => {
    if (!answer || answer === null) {
      return t('result.empty');
    }
    if (answer === 'X') {
      return t('result.multipleMark');
    }
    return answer;
  };

  const getAnswerColor = (answer) => {
    if (!answer || answer === null) {
      return colors.textTertiary;
    }
    if (answer === 'X') {
      return colors.error;
    }
    return colors.success;
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    loadingText: {
      marginTop: 16,
      fontSize: 16,
      color: colors.textSecondary,
    },
    scrollContent: {
      padding: 20,
    },
    confidenceContainer: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 20,
      alignItems: 'center',
      marginBottom: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    confidenceLabel: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: 8,
    },
    confidenceValue: {
      fontSize: 32,
      fontWeight: 'bold',
      color: colors.primary,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 12,
    },
    pickerContainer: {
      backgroundColor: colors.card,
      borderRadius: 8,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
    },
    picker: {
      height: 50,
      color: colors.text,
    },
    answersList: {
      backgroundColor: colors.card,
      borderRadius: 8,
      overflow: 'hidden',
    },
    answerItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    questionNumber: {
      fontSize: 16,
      color: colors.text,
      fontWeight: '500',
    },
    answerValue: {
      fontSize: 16,
      fontWeight: '600',
    },
    statsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      backgroundColor: colors.card,
      borderRadius: 8,
      padding: 20,
      marginBottom: 20,
    },
    statLabel: {
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 4,
    },
    statValue: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.text,
    },
    footer: {
      padding: 20,
      backgroundColor: colors.card,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
  });

  if (loading) {
    return (
      <View style={dynamicStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={dynamicStyles.loadingText}>{t('result.loadingExams')}</Text>
      </View>
    );
  }

  return (
    <View style={dynamicStyles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={dynamicStyles.scrollContent}>
        <View style={dynamicStyles.confidenceContainer}>
          <Text style={dynamicStyles.confidenceLabel}>{t('result.confidenceScore')}</Text>
          <Text style={dynamicStyles.confidenceValue}>
            {confidence ? `${(confidence * 100).toFixed(0)}%` : 'N/A'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={dynamicStyles.sectionTitle}>{t('result.examSelection')}</Text>
          <View style={dynamicStyles.pickerContainer}>
            <Picker
              selectedValue={selectedExamId}
              onValueChange={(itemValue) => setSelectedExamId(itemValue)}
              style={dynamicStyles.picker}
            >
              {exams.length === 0 ? (
                <Picker.Item label={t('result.noExams')} value="" color={colors.text} />
              ) : (
                exams.map((exam) => (
                  <Picker.Item
                    key={exam.id}
                    label={exam.title}
                    value={exam.id}
                    color={colors.text}
                  />
                ))
              )}
            </Picker>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={dynamicStyles.sectionTitle}>{t('result.answers')}</Text>
          <View style={dynamicStyles.answersList}>
            {Object.keys(answers)
              .sort((a, b) => parseInt(a) - parseInt(b))
              .map((questionNum) => {
                const answer = answers[questionNum];
                return (
                  <View key={questionNum} style={dynamicStyles.answerItem}>
                    <Text style={dynamicStyles.questionNumber}>
                      {t('result.question')} {questionNum}
                    </Text>
                    <Text
                      style={[
                        dynamicStyles.answerValue,
                        { color: getAnswerColor(answer) },
                      ]}
                    >
                      {getAnswerDisplay(answer)}
                    </Text>
                  </View>
                );
              })}
          </View>
        </View>

        <View style={dynamicStyles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={dynamicStyles.statLabel}>{t('result.totalQuestions')}</Text>
            <Text style={dynamicStyles.statValue}>{Object.keys(answers).length}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={dynamicStyles.statLabel}>{t('result.answered')}</Text>
            <Text style={[dynamicStyles.statValue, { color: colors.success }]}>
              {Object.values(answers).filter((a) => a && a !== null && a !== 'X').length}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={dynamicStyles.statLabel}>{t('result.emptyCount')}</Text>
            <Text style={[dynamicStyles.statValue, { color: colors.textTertiary }]}>
              {Object.values(answers).filter((a) => !a || a === null).length}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={dynamicStyles.footer}>
        <Button
          title={t('result.saveResults')}
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting || !selectedExamId}
          style={styles.submitButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  section: {
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  submitButton: {
    backgroundColor: '#34C759',
  },
});

export default ResultScreen;
