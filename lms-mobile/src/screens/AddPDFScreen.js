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
import { uploadPDF } from '../services/weekService';
import * as DocumentPicker from 'expo-document-picker';
import Input from '../components/Input';
import Button from '../components/Button';

const AddPDFScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { weekId, courseId } = route.params;
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setFile(result.assets[0]);
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('content.pdfPickError'));
    }
  };

  const handleUpload = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('content.titleRequired'));
      return;
    }

    if (!file) {
      Alert.alert(t('common.error'), t('content.fileRequired'));
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('pdf', {
        uri: file.uri,
        type: 'application/pdf',
        name: file.name || 'document.pdf',
      });
      formData.append('title', title.trim());

      await uploadPDF(weekId, formData);
      Alert.alert(
        t('common.success'),
        t('content.pdfUploadSuccess'),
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
        <Text style={dynamicStyles.title}>{t('content.addPDF')}</Text>

        <Input
          label={t('content.title')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('content.titlePlaceholder')}
          accessibilityLabel={t('content.title')}
        />

        <TouchableOpacity
          style={dynamicStyles.fileButton}
          onPress={handlePickDocument}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('content.selectPDF')}
        >
          <Text style={dynamicStyles.fileButtonText}>
            {file ? t('content.changePDF') : t('content.selectPDF')}
          </Text>
        </TouchableOpacity>

        {file && (
          <View style={dynamicStyles.fileInfo}>
            <Text style={dynamicStyles.fileInfoText}>
              {t('content.selectedFile')}: {file.name}
            </Text>
            <Text style={dynamicStyles.fileInfoText}>
              {t('content.fileSize')}: {(file.size / 1024 / 1024).toFixed(2)} MB
            </Text>
          </View>
        )}

        <Button
          title={uploading ? t('content.uploading') : t('content.upload')}
          onPress={handleUpload}
          loading={uploading}
          disabled={!file || !title.trim()}
          style={{ marginTop: 24 }}
          accessibilityLabel={t('content.upload')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AddPDFScreen;

