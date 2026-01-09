import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  TextInput,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { 
  getPendingEnrollments, 
  approveEnrollment, 
  rejectEnrollment 
} from '../../services/enrollmentService';

const EnrollmentRequestsScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processing, setProcessing] = useState(null);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadEnrollments = useCallback(async () => {
    try {
      const data = await getPendingEnrollments();
      setEnrollments(data);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    loadEnrollments();
  }, [loadEnrollments]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadEnrollments();
    });
    return unsubscribe;
  }, [navigation, loadEnrollments]);

  const onRefresh = () => {
    setRefreshing(true);
    loadEnrollments();
  };

  const handleApprove = async (enrollment) => {
    Alert.alert(
      t('enrollment.approveTitle'),
      t('enrollment.approveConfirm', { name: enrollment.student_name }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.yes'),
          onPress: async () => {
            try {
              setProcessing(enrollment.id);
              await approveEnrollment(enrollment.id);
              Alert.alert(t('common.success'), t('enrollment.approveSuccess'));
              loadEnrollments();
            } catch (error) {
              Alert.alert(t('common.error'), error);
            } finally {
              setProcessing(null);
            }
          }
        }
      ]
    );
  };

  const handleRejectPress = (enrollment) => {
    setSelectedEnrollment(enrollment);
    setRejectReason('');
    setRejectModalVisible(true);
  };

  const handleReject = async () => {
    if (!selectedEnrollment) return;

    try {
      setProcessing(selectedEnrollment.id);
      await rejectEnrollment(selectedEnrollment.id, rejectReason);
      setRejectModalVisible(false);
      Alert.alert(t('common.success'), t('enrollment.rejectSuccess'));
      loadEnrollments();
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderEnrollment = ({ item }) => {
    const isProcessing = processing === item.id;

    return (
      <View style={[styles.requestCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.requestHeader}>
          <View style={styles.studentInfo}>
            <Text style={[styles.studentName, { color: colors.text }]}>
              👤 {item.student_name}
            </Text>
            <Text style={[styles.studentEmail, { color: colors.textSecondary }]}>
              {item.student_email}
            </Text>
          </View>
        </View>

        <View style={[styles.courseTag, { backgroundColor: colors.primary + '20' }]}>
          <Text style={[styles.courseTagText, { color: colors.primary }]}>
            📚 {item.course_title}
          </Text>
        </View>

        {item.request_message && (
          <View style={[styles.messageBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.messageLabel, { color: colors.textSecondary }]}>
              {t('enrollment.studentMessage')}:
            </Text>
            <Text style={[styles.messageText, { color: colors.text }]}>
              "{item.request_message}"
            </Text>
          </View>
        )}

        <Text style={[styles.dateText, { color: colors.textSecondary }]}>
          🕐 {formatDate(item.requested_at)}
        </Text>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.rejectButton]}
            onPress={() => handleRejectPress(item)}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#F44336" size="small" />
            ) : (
              <Text style={styles.rejectButtonText}>✕ {t('enrollment.reject')}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.approveButton]}
            onPress={() => handleApprove(item)}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.approveButtonText}>✓ {t('enrollment.approve')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      padding: 16,
      paddingBottom: 8,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 4,
    },
    headerSubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    countBadge: {
      backgroundColor: colors.primary,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 12,
      alignSelf: 'flex-start',
      marginTop: 8,
    },
    countText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: '600',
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
      <View style={dynamicStyles.header}>
        <Text style={dynamicStyles.headerTitle}>{t('enrollment.pendingRequests')}</Text>
        <Text style={dynamicStyles.headerSubtitle}>
          {t('enrollment.reviewRequests')}
        </Text>
        {enrollments.length > 0 && (
          <View style={dynamicStyles.countBadge}>
            <Text style={dynamicStyles.countText}>
              {enrollments.length} {t('enrollment.pendingCount')}
            </Text>
          </View>
        )}
      </View>

      <FlatList
        data={enrollments}
        renderItem={renderEnrollment}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>🎉</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('enrollment.noPendingRequests')}
            </Text>
          </View>
        }
      />

      {/* Reddetme Modal */}
      <Modal
        visible={rejectModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setRejectModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              ❌ {t('enrollment.rejectRequest')}
            </Text>

            <Text style={[styles.modalInfo, { color: colors.textSecondary }]}>
              {t('enrollment.rejectingStudent', { name: selectedEnrollment?.student_name })}
            </Text>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
              {t('enrollment.optionalReason')}
            </Text>

            <TextInput
              style={[styles.modalInput, { 
                backgroundColor: colors.background, 
                color: colors.text,
                borderColor: colors.border 
              }]}
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder={t('enrollment.reasonPlaceholder')}
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelModalButton, { borderColor: colors.border }]}
                onPress={() => setRejectModalVisible(false)}
                disabled={processing !== null}
              >
                <Text style={[styles.cancelModalText, { color: colors.text }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.rejectModalButton]}
                onPress={handleReject}
                disabled={processing !== null}
              >
                {processing !== null ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.rejectModalText}>
                    {t('enrollment.confirmReject')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  requestCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 14,
  },
  courseTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  courseTagText: {
    fontSize: 14,
    fontWeight: '600',
  },
  messageBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  messageLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  dateText: {
    fontSize: 12,
    marginBottom: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectButton: {
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#F44336',
  },
  rejectButtonText: {
    color: '#F44336',
    fontSize: 14,
    fontWeight: '600',
  },
  approveButton: {
    backgroundColor: '#4CAF50',
  },
  approveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalInfo: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelModalButton: {
    borderWidth: 1,
  },
  cancelModalText: {
    fontSize: 16,
    fontWeight: '600',
  },
  rejectModalButton: {
    backgroundColor: '#F44336',
  },
  rejectModalText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EnrollmentRequestsScreen;

