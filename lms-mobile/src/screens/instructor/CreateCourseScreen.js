import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { createCourse } from '../../services/courseService';
import Input from '../../components/Input';
import Button from '../../components/Button';

const SEMESTERS = [
  { value: 'Güz', labelKey: 'student.courses.fall' },
  { value: 'Bahar', labelKey: 'student.courses.spring' },
  { value: 'Yaz', labelKey: 'student.courses.summer' },
];

const CreateCourseScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [semester, setSemester] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('instructor.courses.titleRequired'));
      return;
    }

    if (!semester) {
      Alert.alert(t('common.error'), t('instructor.courses.semesterRequired'));
      return;
    }

    try {
      setLoading(true);
      await createCourse(title.trim(), description.trim(), semester);
      Alert.alert(
        t('common.success'),
        t('instructor.courses.createSuccess'),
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
    label: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
      marginTop: 16,
    },
    semesterContainer: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 8,
    },
    semesterButton: {
      flex: 1,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.card,
      alignItems: 'center',
    },
    semesterButtonSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + '15',
    },
    semesterText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    semesterTextSelected: {
      color: colors.primary,
    },
    requiredNote: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 4,
    },
  });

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
          {t('instructor.courses.createCourse')}
        </Text>

        <Input
          label={t('instructor.courses.courseTitle')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('instructor.courses.courseTitlePlaceholder')}
        />

        <Text style={dynamicStyles.label}>
          {t('instructor.courses.semester')} *
        </Text>
        <View style={dynamicStyles.semesterContainer}>
          {SEMESTERS.map((sem) => (
            <TouchableOpacity
              key={sem.value}
              style={[
                dynamicStyles.semesterButton,
                semester === sem.value && dynamicStyles.semesterButtonSelected,
              ]}
              onPress={() => setSemester(sem.value)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  dynamicStyles.semesterText,
                  semester === sem.value && dynamicStyles.semesterTextSelected,
                ]}
              >
                {t(sem.labelKey)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={dynamicStyles.requiredNote}>
          {t('instructor.courses.semesterNote')}
        </Text>

        <Input
          label={t('instructor.courses.courseDescription')}
          value={description}
          onChangeText={setDescription}
          placeholder={t('instructor.courses.courseDescriptionPlaceholder')}
          multiline
          numberOfLines={4}
          style={{ minHeight: 100 }}
        />

        <Button
          title={t('instructor.courses.create')}
          onPress={handleCreate}
          loading={loading}
          style={{ marginTop: 24 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateCourseScreen;

