import React, { useState, useEffect, useContext } from 'react';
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
import { submitAssignment, getMySubmission } from '../services/assignmentService';
import * as DocumentPicker from 'expo-document-picker';
import Button from '../components/Button';

const SubmitAssignmentScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { assignmentId, assignment } = route.params;
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [mySubmission, setMySubmission] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMySubmission();
  }, [assignmentId]);

  const loadMySubmission = async () => {
    try {
      setLoading(true);
      const submission = await getMySubmission(assignmentId);
      setMySubmission(submission);
    } catch (error) {
      // Teslim edilmemiş
      setMySubmission(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/zip', 'application/x-zip-compressed'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setFile(result.assets[0]);
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('assignment.filePickError'));
    }
  };

  // Dosya türünü belirle
  const getFileType = (fileName) => {
    const ext = fileName?.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'application/pdf';
    if (ext === 'zip') return 'application/zip';
    return 'application/octet-stream';
  };

  const handleSubmit = async () => {
    if (!file) {
      Alert.alert(t('common.error'), t('assignment.fileRequired'));
      return;
    }

    const dueDate = new Date(assignment.due_date);
    const now = new Date();
    const isExpired = now > dueDate;

    // Geç teslim edilebilir ama kullanıcıya bilgi verilir
    if (isExpired) {
      Alert.alert(
        t('assignment.lateSubmission'),
        t('assignment.lateSubmissionMessage'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('assignment.submitAnyway'),
            onPress: () => performSubmit(),
          },
        ]
      );
      return;
    }

    performSubmit();
  };

  const performSubmit = async () => {

    Alert.alert(
      t('assignment.submitConfirm'),
      t('assignment.submitConfirmMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('assignment.submit'),
          onPress: async () => {
            try {
              setSubmitting(true);
              const formData = new FormData();
              const fileExtension = file.name?.split('.').pop()?.toLowerCase() || 'pdf';
              formData.append('file', {
                uri: file.uri,
                type: getFileType(file.name),
                name: file.name || `assignment.${fileExtension}`,
              });

              await submitAssignment(assignmentId, formData);
              Alert.alert(
                t('common.success'),
                t('assignment.submitSuccess'),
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
              setSubmitting(false);
            }
          },
        },
      ]
    );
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
      marginBottom: 8,
    },
    assignmentCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    assignmentTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 12,
    },
    assignmentDescription: {
      fontSize: 16,
      color: colors.textSecondary,
      marginBottom: 12,
      lineHeight: 24,
    },
    dueDate: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.error,
    },
    submissionCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.success,
    },
    submissionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.success,
      marginBottom: 8,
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

  if (loading) {
    return (
      <View style={[dynamicStyles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const dueDate = new Date(assignment.due_date);
  const now = new Date();
  const isExpired = now > dueDate;
  const timeRemaining = Math.max(0, Math.floor((dueDate - now) / (1000 * 60 * 60)));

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
        <Text style={dynamicStyles.title}>{t('assignment.submit')}</Text>

        <View style={dynamicStyles.assignmentCard}>
          <Text style={dynamicStyles.assignmentTitle}>{assignment.title}</Text>
          {assignment.description && (
            <Text style={dynamicStyles.assignmentDescription}>{assignment.description}</Text>
          )}
          <Text style={dynamicStyles.dueDate}>
            {t('assignment.dueDate')}: {dueDate.toLocaleDateString('tr-TR')} {dueDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {!isExpired && (
            <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8 }}>
              {t('assignment.timeRemaining')}: {timeRemaining} {t('assignment.hours')}
            </Text>
          )}
        </View>

        {mySubmission && (
          <View style={dynamicStyles.submissionCard}>
            <Text style={dynamicStyles.submissionTitle}>{t('assignment.alreadySubmitted')}</Text>
            <Text style={{ fontSize: 14, color: colors.textSecondary }}>
              {t('assignment.submittedAt')}: {new Date(mySubmission.submitted_at).toLocaleString('tr-TR')}
            </Text>
            {mySubmission.is_late && (
              <View style={{
                backgroundColor: colors.error + '20',
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                marginTop: 8,
                alignSelf: 'flex-start',
              }}>
                <Text style={{ fontSize: 12, color: colors.error, fontWeight: '600' }}>
                  {t('assignment.late')}
                </Text>
              </View>
            )}
            {mySubmission.grade !== null && mySubmission.grade !== undefined && (
              <View style={{
                backgroundColor: colors.primary + '20',
                borderRadius: 12,
                padding: 16,
                marginTop: 12,
                alignItems: 'center',
              }}>
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 4 }}>
                  {t('assignment.yourGrade')}
                </Text>
                <Text style={{ fontSize: 32, fontWeight: 'bold', color: colors.primary }}>
                  {mySubmission.grade}
                </Text>
                {mySubmission.feedback && (
                  <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
                    {t('assignment.feedback')}: {mySubmission.feedback}
                  </Text>
                )}
              </View>
            )}
            {(mySubmission.grade === null || mySubmission.grade === undefined) && (
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 8, fontStyle: 'italic' }}>
                {t('assignment.notGradedYet')}
              </Text>
            )}
          </View>
        )}

        {isExpired && (
          <View style={dynamicStyles.assignmentCard}>
            <Text style={[dynamicStyles.dueDate, { textAlign: 'center', marginBottom: 8 }]}>
              {t('assignment.expired')}
            </Text>
            <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center' }}>
              {t('assignment.lateSubmissionWarning')}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={dynamicStyles.fileButton}
          onPress={handlePickDocument}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('assignment.selectFile')}
        >
          <Text style={dynamicStyles.fileButtonText}>
            {file ? t('assignment.changeFile') : t('assignment.selectFile')}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
            {t('assignment.supportedFormats')}
          </Text>
        </TouchableOpacity>

        {file && (
          <View style={dynamicStyles.fileInfo}>
            <Text style={dynamicStyles.fileInfoText}>
              {t('assignment.selectedFile')}: {file.name}
            </Text>
            <Text style={dynamicStyles.fileInfoText}>
              {t('assignment.fileSize')}: {(file.size / 1024 / 1024).toFixed(2)} MB
            </Text>
          </View>
        )}

        <Button
          title={isExpired ? t('assignment.submitLate') : t('assignment.submit')}
          onPress={handleSubmit}
          loading={submitting}
          disabled={!file}
          style={{ marginTop: 24 }}
          accessibilityLabel={t('assignment.submit')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default SubmitAssignmentScreen;

