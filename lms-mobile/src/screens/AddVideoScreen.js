import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { uploadVideo, addYouTube } from '../services/weekService';
import * as ImagePicker from 'expo-image-picker';
import Input from '../components/Input';
import Button from '../components/Button';

const AddVideoScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { weekId, courseId } = route.params;
  const [uploadType, setUploadType] = useState('file'); // 'file' veya 'link'
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const handlePickVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setFile(result.assets[0]);
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('content.videoPickError'));
    }
  };

  const handleUpload = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('content.titleRequired'));
      return;
    }

    try {
      setUploading(true);

      if (uploadType === 'file') {
        if (!file) {
          Alert.alert(t('common.error'), t('content.fileRequired'));
          return;
        }

        const formData = new FormData();
        formData.append('video', {
          uri: file.uri,
          type: file.mimeType || 'video/mp4',
          name: file.fileName || file.uri.split('/').pop() || 'video.mp4',
        });
        formData.append('title', title.trim());

        await uploadVideo(weekId, formData);
        Alert.alert(
          t('common.success'),
          t('content.videoUploadSuccess'),
          [
            {
              text: t('common.ok'),
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        if (!youtubeUrl.trim()) {
          Alert.alert(t('common.error'), t('content.youtubeUrlRequired'));
          return;
        }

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
      }
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setUploading(false);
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
      gap: 12,
      marginBottom: 20,
    },
    typeButton: {
      flex: 1,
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
    typeButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    typeButtonTextSelected: {
      color: colors.primary,
    },
    fileButton: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 20,
      alignItems: 'center',
      borderWidth: 2,
      borderColor: colors.border,
      borderStyle: 'dashed',
      marginBottom: 20,
    },
    fileButtonText: {
      fontSize: 16,
      color: colors.primary,
      fontWeight: '600',
    },
    fileInfo: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
    },
    fileInfoText: {
      fontSize: 14,
      color: colors.text,
      marginBottom: 4,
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
        <Text style={dynamicStyles.title}>{t('content.addVideo')}</Text>

        <View style={dynamicStyles.typeContainer}>
          <Text style={dynamicStyles.typeLabel}>{t('content.uploadType')}</Text>
          <View style={dynamicStyles.typeButtons}>
            <TouchableOpacity
              style={[
                dynamicStyles.typeButton,
                uploadType === 'file' && dynamicStyles.typeButtonSelected,
              ]}
              onPress={() => setUploadType('file')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  dynamicStyles.typeButtonText,
                  uploadType === 'file' && dynamicStyles.typeButtonTextSelected,
                ]}
              >
                {t('content.uploadFile')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                dynamicStyles.typeButton,
                uploadType === 'link' && dynamicStyles.typeButtonSelected,
              ]}
              onPress={() => setUploadType('link')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  dynamicStyles.typeButtonText,
                  uploadType === 'link' && dynamicStyles.typeButtonTextSelected,
                ]}
              >
                {t('content.uploadLink')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Input
          label={t('content.title')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('content.titlePlaceholder')}
          accessibilityLabel={t('content.title')}
        />

        {uploadType === 'file' ? (
          <>
            <TouchableOpacity
              style={dynamicStyles.fileButton}
              onPress={handlePickVideo}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={t('content.selectVideo')}
            >
              <Text style={dynamicStyles.fileButtonText}>
                {file ? t('content.changeVideo') : t('content.selectVideo')}
              </Text>
            </TouchableOpacity>

            {file && (
              <View style={dynamicStyles.fileInfo}>
                <Text style={dynamicStyles.fileInfoText}>
                  {t('content.selectedFile')}: {file.fileName || file.uri.split('/').pop() || 'video.mp4'}
                </Text>
                {file.fileSize && (
                  <Text style={dynamicStyles.fileInfoText}>
                    {t('content.fileSize')}: {(file.fileSize / 1024 / 1024).toFixed(2)} MB
                  </Text>
                )}
                {file.duration && (
                  <Text style={dynamicStyles.fileInfoText}>
                    {t('content.duration')}: {Math.floor(file.duration / 60)}:{String(Math.floor(file.duration % 60)).padStart(2, '0')}
                  </Text>
                )}
              </View>
            )}
          </>
        ) : (
          <Input
            label={t('content.youtubeUrl')}
            value={youtubeUrl}
            onChangeText={setYoutubeUrl}
            placeholder={t('content.youtubeUrlPlaceholder')}
            keyboardType="url"
            autoCapitalize="none"
            accessibilityLabel={t('content.youtubeUrl')}
          />
        )}

        <Button
          title={uploading ? t('content.uploading') : t('content.upload')}
          onPress={handleUpload}
          loading={uploading}
          disabled={
            !title.trim() || (uploadType === 'file' && !file) || (uploadType === 'link' && !youtubeUrl.trim())
          }
          style={{ marginTop: 24 }}
          accessibilityLabel={t('content.upload')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AddVideoScreen;

