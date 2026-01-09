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
import { createContent } from '../../services/contentService';
import Input from '../../components/Input';
import Button from '../../components/Button';

const CreateContentScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { courseId, sectionId } = route.params;
  const [contentType, setContentType] = useState('pdf');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const contentTypes = [
    { value: 'pdf', label: t('content.types.pdf'), icon: '📄' },
    { value: 'video', label: t('content.types.video'), icon: '🎥' },
    { value: 'link', label: t('content.types.link'), icon: '🔗' },
  ];

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('content.contentTitleRequired'));
      return;
    }

    if (!url.trim()) {
      Alert.alert(t('common.error'), t('content.urlRequired'));
      return;
    }

    try {
      setLoading(true);
      await createContent(sectionId, contentType, title.trim(), url.trim(), description.trim());
      Alert.alert(
        t('common.success'),
        t('content.contentCreateSuccess'),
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
    typeContainer: {
      marginBottom: 20,
    },
    typeLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 12,
    },
    typeButtons: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    typeButton: {
      flex: 1,
      minWidth: '30%',
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      borderWidth: 2,
      borderColor: colors.border,
    },
    typeButtonSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + '20',
    },
    typeIcon: {
      fontSize: 32,
      marginBottom: 8,
    },
    typeText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    typeTextSelected: {
      color: colors.primary,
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
        <Text style={dynamicStyles.title}>{t('content.createContent')}</Text>

        <View style={dynamicStyles.typeContainer}>
          <Text style={dynamicStyles.typeLabel}>{t('content.contentType')}</Text>
          <View style={dynamicStyles.typeButtons}>
            {contentTypes.map((type) => (
              <TouchableOpacity
                key={type.value}
                style={[
                  dynamicStyles.typeButton,
                  contentType === type.value && dynamicStyles.typeButtonSelected,
                ]}
                onPress={() => setContentType(type.value)}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`${t('content.contentType')}: ${type.label}`}
                accessibilityState={{ selected: contentType === type.value }}
              >
                <Text style={dynamicStyles.typeIcon}>{type.icon}</Text>
                <Text
                  style={[
                    dynamicStyles.typeText,
                    contentType === type.value && dynamicStyles.typeTextSelected,
                  ]}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Input
          label={t('content.contentTitle')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('content.contentTitlePlaceholder')}
          accessibilityLabel={t('content.contentTitle')}
        />

        <Input
          label={
            contentType === 'pdf'
              ? t('content.pdfUrl')
              : contentType === 'video'
              ? t('content.videoUrl')
              : t('content.linkUrl')
          }
          value={url}
          onChangeText={setUrl}
          placeholder={
            contentType === 'pdf'
              ? t('content.pdfUrlPlaceholder')
              : contentType === 'video'
              ? t('content.videoUrlPlaceholder')
              : t('content.linkUrlPlaceholder')
          }
          keyboardType="url"
          autoCapitalize="none"
          accessibilityLabel={t('content.url')}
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

export default CreateContentScreen;

