import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { createExam } from '../../services/examService';
import Input from '../../components/Input';
import Button from '../../components/Button';

const CreateExamScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { courseId } = route.params;
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [questionCount, setQuestionCount] = useState('');
  const [answerKey, setAnswerKey] = useState('');
  const [loading, setLoading] = useState(false);

  // Cevap anahtarını parse et (örn: "ABCDABCDAB" -> {"1": "A", "2": "B", ...})
  const parseAnswerKey = (input) => {
    const cleanInput = input.toUpperCase().replace(/[^A-E]/g, '');
    const answerObj = {};
    for (let i = 0; i < cleanInput.length; i++) {
      answerObj[(i + 1).toString()] = cleanInput[i];
    }
    return answerObj;
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('instructor.exams.titleRequired'));
      return;
    }

    const duration = parseInt(durationMinutes);
    if (!duration || duration <= 0) {
      Alert.alert(t('common.error'), t('instructor.exams.durationRequired'));
      return;
    }

    const count = parseInt(questionCount);
    if (!count || count <= 0) {
      Alert.alert(t('common.error'), t('instructor.exams.questionCountRequired') || 'Soru sayısı zorunludur');
      return;
    }

    const cleanAnswerKey = answerKey.toUpperCase().replace(/[^A-E]/g, '');
    if (!cleanAnswerKey || cleanAnswerKey.length !== count) {
      Alert.alert(
        t('common.error'), 
        t('instructor.exams.answerKeyMismatch') || `Cevap anahtarı ${count} soru için ${count} cevap içermelidir. Şu an ${cleanAnswerKey.length} cevap var.`
      );
      return;
    }

    try {
      setLoading(true);
      const parsedAnswerKey = parseAnswerKey(cleanAnswerKey);
      await createExam(courseId, title.trim(), duration, count, parsedAnswerKey);
      Alert.alert(
        t('common.success'),
        t('instructor.exams.createSuccess'),
        [
          {
            text: t('common.ok'),
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert(t('common.error'), error);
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
      padding: 20,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 24,
    },
    answerKeyInfo: {
      backgroundColor: colors.card,
      borderRadius: 8,
      padding: 12,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    answerKeyInfoText: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    answerKeyPreview: {
      marginTop: 8,
      fontSize: 12,
      color: colors.primary,
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
  });

  const cleanAnswerKey = answerKey.toUpperCase().replace(/[^A-E]/g, '');
  const parsedPreview = parseAnswerKey(cleanAnswerKey);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={dynamicStyles.container}
    >
      <ScrollView
        style={dynamicStyles.container}
        contentContainerStyle={dynamicStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={dynamicStyles.title}>
          {t('instructor.exams.createExam')}
        </Text>

        <Input
          label={t('instructor.exams.examTitle')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('instructor.exams.examTitlePlaceholder')}
        />

        <Input
          label={t('instructor.exams.duration')}
          value={durationMinutes}
          onChangeText={setDurationMinutes}
          placeholder={t('instructor.exams.durationPlaceholder')}
          keyboardType="numeric"
        />

        <Input
          label={t('instructor.exams.questionCount') || 'Soru Sayısı'}
          value={questionCount}
          onChangeText={setQuestionCount}
          placeholder={t('instructor.exams.questionCountPlaceholder') || 'Örn: 20'}
          keyboardType="numeric"
        />

        <Input
          label={t('instructor.exams.answerKey') || 'Cevap Anahtarı'}
          value={answerKey}
          onChangeText={setAnswerKey}
          placeholder={t('instructor.exams.answerKeyPlaceholder') || 'Örn: ABCDABCDABCDABCDABCD'}
          autoCapitalize="characters"
          multiline
        />

        <View style={dynamicStyles.answerKeyInfo}>
          <Text style={dynamicStyles.answerKeyInfoText}>
            💡 {t('instructor.exams.answerKeyHelp') || 'Sadece A, B, C, D, E harflerini sırayla yazın. Örneğin 20 soruluk bir sınav için: ABCDABCDABCDABCDABCD'}
          </Text>
          {cleanAnswerKey.length > 0 && (
            <Text style={dynamicStyles.answerKeyPreview}>
              ✓ {cleanAnswerKey.length} cevap girildi: {Object.entries(parsedPreview).slice(0, 5).map(([k, v]) => `${k}:${v}`).join(', ')}{cleanAnswerKey.length > 5 ? '...' : ''}
            </Text>
          )}
        </View>

        <Button
          title={t('instructor.exams.create')}
          onPress={handleCreate}
          loading={loading}
          disabled={!title.trim() || !durationMinutes || !questionCount || !answerKey}
          style={{ marginTop: 24 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateExamScreen;

