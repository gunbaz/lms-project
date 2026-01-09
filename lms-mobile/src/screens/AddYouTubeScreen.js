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
import { ThemeContext } from '../context/ThemeContext';
import { addYouTube } from '../services/weekService';
import Input from '../components/Input';
import Button from '../components/Button';

const AddYouTubeScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { weekId, courseId } = route.params;
  const [title, setTitle] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAdd = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('content.titleRequired'));
      return;
    }

    if (!youtubeUrl.trim()) {
      Alert.alert(t('common.error'), t('content.youtubeUrlRequired'));
      return;
    }

    // YouTube URL validasyonu
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;
    if (!youtubeRegex.test(youtubeUrl.trim())) {
      Alert.alert(t('common.error'), t('content.invalidYouTubeUrl'));
      return;
    }

    try {
      setLoading(true);
      await addYouTube(weekId, title.trim(), youtubeUrl.trim());
      Alert.alert(
        t('common.success'),
        t('content.youtubeAddSuccess'),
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
        <Text style={dynamicStyles.title}>{t('content.addYouTube')}</Text>

        <Input
          label={t('content.title')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('content.titlePlaceholder')}
          accessibilityLabel={t('content.title')}
        />

        <Input
          label={t('content.youtubeUrl')}
          value={youtubeUrl}
          onChangeText={setYoutubeUrl}
          placeholder={t('content.youtubeUrlPlaceholder')}
          keyboardType="url"
          autoCapitalize="none"
          accessibilityLabel={t('content.youtubeUrl')}
        />

        <Button
          title={t('content.add')}
          onPress={handleAdd}
          loading={loading}
          disabled={!title.trim() || !youtubeUrl.trim()}
          style={{ marginTop: 24 }}
          accessibilityLabel={t('content.add')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AddYouTubeScreen;

