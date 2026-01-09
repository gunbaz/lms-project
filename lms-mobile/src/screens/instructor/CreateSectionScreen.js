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
import { createSection } from '../../services/contentService';
import Input from '../../components/Input';
import Button from '../../components/Button';

const CreateSectionScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { courseId } = route.params;
  const [title, setTitle] = useState('');
  const [weekNumber, setWeekNumber] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('content.sectionTitleRequired'));
      return;
    }

    const week = parseInt(weekNumber);
    if (!week || week < 1) {
      Alert.alert(t('common.error'), t('content.weekNumberRequired'));
      return;
    }

    try {
      setLoading(true);
      await createSection(courseId, title.trim(), week, description.trim());
      Alert.alert(
        t('common.success'),
        t('content.sectionCreateSuccess'),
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
        <Text style={dynamicStyles.title}>{t('content.createSection')}</Text>

        <Input
          label={t('content.sectionTitle')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('content.sectionTitlePlaceholder')}
          accessibilityLabel={t('content.sectionTitle')}
        />

        <Input
          label={t('content.weekNumber')}
          value={weekNumber}
          onChangeText={setWeekNumber}
          placeholder={t('content.weekNumberPlaceholder')}
          keyboardType="numeric"
          accessibilityLabel={t('content.weekNumber')}
        />

        <Input
          label={t('content.description')}
          value={description}
          onChangeText={setDescription}
          placeholder={t('content.descriptionPlaceholder')}
          multiline
          numberOfLines={4}
          style={{ minHeight: 100 }}
          accessibilityLabel={t('content.description')}
        />

        <Button
          title={t('content.create')}
          onPress={handleCreate}
          loading={loading}
          style={{ marginTop: 24 }}
          accessibilityLabel={t('content.create')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default CreateSectionScreen;

