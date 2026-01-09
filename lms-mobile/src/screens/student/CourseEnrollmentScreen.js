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
import { getAvailableCourses, requestEnrollment, cancelEnrollment } from '../../services/enrollmentService';

const CourseEnrollmentScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [enrollMessage, setEnrollMessage] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const data = await getAvailableCourses();
      setCourses(data.courses);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const onRefresh = () => {
    setRefreshing(true);
    loadCourses();
  };

  const handleEnrollPress = (course) => {
    if (course.enrollment_status === 'approved') {
      Alert.alert(t('common.info'), t('enrollment.alreadyEnrolled'));
      return;
    }
    if (course.enrollment_status === 'pending') {
      Alert.alert(t('common.info'), t('enrollment.pendingRequest'));
      return;
    }
    setSelectedCourse(course);
    setEnrollMessage('');
    setModalVisible(true);
  };

  const handleEnroll = async () => {
    if (!selectedCourse) return;

    try {
      setEnrolling(true);
      await requestEnrollment(selectedCourse.id, enrollMessage);
      setModalVisible(false);
      Alert.alert(t('common.success'), t('enrollment.requestSent'));
      loadCourses();
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setEnrolling(false);
    }
  };

  const handleCancelRequest = async (course) => {
    Alert.alert(
      t('enrollment.cancelRequest'),
      t('enrollment.cancelConfirm'),
      [
        { text: t('common.no'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: async () => {
            try {
              // Önce enrollment ID'yi bulmamız gerekiyor
              // Bu durumda courses listesinde yoksa API'den almamız gerekir
              // Şimdilik basit tutuyoruz - yeniden kayıt isteği ile çözülebilir
              Alert.alert(t('common.info'), t('enrollment.usePendingScreen'));
            } catch (error) {
              Alert.alert(t('common.error'), error);
            }
          }
        }
      ]
    );
  };

  const getStatusBadge = (status, rejectionReason) => {
    switch (status) {
      case 'approved':
        return {
          text: t('enrollment.statusApproved'),
          color: '#4CAF50',
          bgColor: '#E8F5E9'
        };
      case 'pending':
        return {
          text: t('enrollment.statusPending'),
          color: '#FF9800',
          bgColor: '#FFF3E0'
        };
      case 'rejected':
        return {
          text: t('enrollment.statusRejected'),
          color: '#F44336',
          bgColor: '#FFEBEE'
        };
      default:
        return null;
    }
  };

  const renderCourse = ({ item }) => {
    const statusBadge = getStatusBadge(item.enrollment_status, item.rejection_reason);
    const canEnroll = !item.enrollment_status || item.enrollment_status === 'rejected';

    return (
      <View style={[styles.courseCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.courseHeader}>
          <Text style={[styles.courseTitle, { color: colors.text }]}>{item.title}</Text>
          {statusBadge && (
            <View style={[styles.statusBadge, { backgroundColor: statusBadge.bgColor }]}>
              <Text style={[styles.statusText, { color: statusBadge.color }]}>
                {statusBadge.text}
              </Text>
            </View>
          )}
        </View>

        {item.description && (
          <Text style={[styles.courseDescription, { color: colors.textSecondary }]} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        <Text style={[styles.instructorText, { color: colors.textSecondary }]}>
          👨‍🏫 {item.instructor_name || t('enrollment.noInstructor')}
        </Text>

        {item.enrollment_status === 'rejected' && item.rejection_reason && (
          <View style={[styles.rejectionBox, { backgroundColor: '#FFEBEE' }]}>
            <Text style={styles.rejectionLabel}>{t('enrollment.rejectionReason')}:</Text>
            <Text style={styles.rejectionText}>{item.rejection_reason}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.enrollButton,
            {
              backgroundColor: canEnroll ? colors.primary : colors.border,
              opacity: canEnroll ? 1 : 0.6
            }
          ]}
          onPress={() => handleEnrollPress(item)}
          disabled={item.enrollment_status === 'approved'}
        >
          <Text style={styles.enrollButtonText}>
            {item.enrollment_status === 'approved'
              ? `✓ ${t('enrollment.enrolled')}`
              : item.enrollment_status === 'pending'
              ? `⏳ ${t('enrollment.pending')}`
              : item.enrollment_status === 'rejected'
              ? `🔄 ${t('enrollment.retryEnroll')}`
              : `📝 ${t('enrollment.enroll')}`}
          </Text>
        </TouchableOpacity>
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
        <Text style={dynamicStyles.headerTitle}>{t('enrollment.availableCourses')}</Text>
        <Text style={dynamicStyles.headerSubtitle}>
          {t('enrollment.selectCourseToEnroll')}
        </Text>
      </View>

      <FlatList
        data={courses}
        renderItem={renderCourse}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('enrollment.noCourses')}
            </Text>
          </View>
        }
      />

      {/* Kayıt Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              📝 {t('enrollment.enrollRequest')}
            </Text>

            <Text style={[styles.modalCourseTitle, { color: colors.primary }]}>
              {selectedCourse?.title}
            </Text>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
              {t('enrollment.optionalMessage')}
            </Text>

            <TextInput
              style={[styles.modalInput, { 
                backgroundColor: colors.background, 
                color: colors.text,
                borderColor: colors.border 
              }]}
              value={enrollMessage}
              onChangeText={setEnrollMessage}
              placeholder={t('enrollment.messagePlaceholder')}
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { borderColor: colors.border }]}
                onPress={() => setModalVisible(false)}
                disabled={enrolling}
              >
                <Text style={[styles.cancelButtonText, { color: colors.text }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton, { backgroundColor: colors.primary }]}
                onPress={handleEnroll}
                disabled={enrolling}
              >
                {enrolling ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {t('enrollment.sendRequest')}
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
  courseCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  courseTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  courseDescription: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
  instructorText: {
    fontSize: 14,
    marginBottom: 12,
  },
  rejectionBox: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  rejectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F44336',
    marginBottom: 4,
  },
  rejectionText: {
    fontSize: 13,
    color: '#C62828',
  },
  enrollButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  enrollButtonText: {
    color: '#fff',
    fontSize: 16,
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
  modalCourseTitle: {
    fontSize: 16,
    fontWeight: '600',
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
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {},
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CourseEnrollmentScreen;

