import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Linking,
  Modal,
  TextInput,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { AuthContext } from '../../context/AuthContext';
import { getCourseById, updateCourse } from '../../services/courseService';
import { getExamsByCourse, deleteExam } from '../../services/examService';

const CourseDetailScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const { courseId } = route.params;
  const [course, setCourse] = useState(null);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [zoomModalVisible, setZoomModalVisible] = useState(false);
  const [zoomLink, setZoomLink] = useState('');
  const [savingZoom, setSavingZoom] = useState(false);

  useEffect(() => {
    loadData();
  }, [courseId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [courseData, examsData] = await Promise.all([
        getCourseById(courseId),
        getExamsByCourse(courseId),
      ]);
      setCourse(courseData);
      setExams(examsData);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleViewWeeks = () => {
    navigation.navigate('CourseWeeks', { courseId });
  };

  const handleCreateExam = () => {
    navigation.navigate('CreateExam', { courseId });
  };

  const handleOpenZoom = async () => {
    if (course?.zoom_link) {
      try {
        const canOpen = await Linking.canOpenURL(course.zoom_link);
        if (canOpen) {
          await Linking.openURL(course.zoom_link);
        } else {
          Alert.alert(t('common.error'), t('course.zoomOpenError') || 'Zoom linki açılamadı');
        }
      } catch (error) {
        Alert.alert(t('common.error'), t('course.zoomOpenError') || 'Zoom linki açılırken hata oluştu');
      }
    }
  };

  const handleEditZoom = () => {
    setZoomLink(course?.zoom_link || '');
    setZoomModalVisible(true);
  };

  const handleSaveZoom = async () => {
    try {
      setSavingZoom(true);
      await updateCourse(courseId, { zoom_link: zoomLink.trim() || null });
      setCourse(prev => ({ ...prev, zoom_link: zoomLink.trim() || null }));
      setZoomModalVisible(false);
      Alert.alert(t('common.success'), t('course.zoomSaved') || 'Zoom linki kaydedildi');
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setSavingZoom(false);
    }
  };

  const isInstructor = user?.role === 'instructor' || user?.role === 'admin';

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
    },
    courseCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 20,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    courseTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 8,
    },
    courseDescription: {
      fontSize: 16,
      color: colors.textSecondary,
      lineHeight: 24,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 16,
      marginTop: 8,
    },
    actionButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      marginBottom: 16,
    },
    actionButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    empty: {
      padding: 32,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: 16,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    zoomButton: {
      backgroundColor: '#2D8CFF',
      borderRadius: 12,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    zoomButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    zoomEditButton: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
      borderWidth: 2,
      borderColor: '#2D8CFF',
      borderStyle: 'dashed',
    },
    zoomEditButtonText: {
      color: '#2D8CFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 24,
      width: '90%',
      maxWidth: 400,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 16,
      textAlign: 'center',
    },
    modalInput: {
      backgroundColor: colors.background,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: colors.text,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    modalButton: {
      flex: 1,
      padding: 14,
      borderRadius: 8,
      alignItems: 'center',
    },
    modalCancelButton: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalSaveButton: {
      backgroundColor: '#2D8CFF',
    },
    modalCancelText: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '600',
    },
    modalSaveText: {
      color: '#fff',
      fontSize: 16,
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
    <ScrollView
      style={dynamicStyles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <View style={dynamicStyles.content}>
        {course && (
          <View style={dynamicStyles.courseCard}>
            <Text style={dynamicStyles.courseTitle}>{course.title}</Text>
            {course.description && (
              <Text style={dynamicStyles.courseDescription}>{course.description}</Text>
            )}
          </View>
        )}

        {/* Zoom Linki */}
        <Text style={dynamicStyles.sectionTitle}>📹 {t('course.zoomMeeting') || 'Zoom Toplantısı'}</Text>
        
        {course?.zoom_link ? (
          <View>
            <TouchableOpacity
              style={dynamicStyles.zoomButton}
              onPress={handleOpenZoom}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 20 }}>🎥</Text>
              <Text style={dynamicStyles.zoomButtonText}>
                {t('course.joinZoom') || 'Zoom Toplantısına Katıl'}
              </Text>
            </TouchableOpacity>
            {isInstructor && (
              <TouchableOpacity
                style={dynamicStyles.zoomEditButton}
                onPress={handleEditZoom}
                activeOpacity={0.7}
              >
                <Text style={{ fontSize: 16 }}>✏️</Text>
                <Text style={dynamicStyles.zoomEditButtonText}>
                  {t('course.editZoomLink') || 'Zoom Linkini Düzenle'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          isInstructor ? (
            <TouchableOpacity
              style={dynamicStyles.zoomEditButton}
              onPress={handleEditZoom}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 20 }}>➕</Text>
              <Text style={dynamicStyles.zoomEditButtonText}>
                {t('course.addZoomLink') || 'Zoom Linki Ekle'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={dynamicStyles.empty}>
              <Text style={dynamicStyles.emptyText}>
                {t('course.noZoomLink') || 'Henüz Zoom linki eklenmemiş'}
              </Text>
            </View>
          )
        )}

        {/* Haftalar */}
        <Text style={dynamicStyles.sectionTitle}>{t('weeks.title')}</Text>
        <TouchableOpacity
          style={dynamicStyles.actionButton}
          onPress={handleViewWeeks}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('weeks.viewWeeks')}
        >
          <Text style={dynamicStyles.actionButtonText}>
            📚 {t('weeks.viewWeeks')}
          </Text>
        </TouchableOpacity>

        {/* Sınavlar */}
        <Text style={dynamicStyles.sectionTitle}>{t('instructor.exams.exams')}</Text>

        {isInstructor && (
          <TouchableOpacity
            style={dynamicStyles.actionButton}
            onPress={handleCreateExam}
            activeOpacity={0.7}
          >
            <Text style={dynamicStyles.actionButtonText}>
              {t('instructor.exams.createExam')}
            </Text>
          </TouchableOpacity>
        )}

        {exams.length > 0 ? (
          exams.map((exam) => (
            <View
              key={exam.id}
              style={{
                backgroundColor: colors.card,
                borderRadius: 12,
                padding: 16,
                marginBottom: 12,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
                {exam.title}
              </Text>
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 4 }}>
                {t('instructor.exams.duration')}: {exam.duration_minutes} {t('instructor.exams.minutes')}
              </Text>
              {isInstructor && (
                <View style={{ marginTop: 12, gap: 8 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: colors.primary,
                        borderRadius: 8,
                        padding: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={() => navigation.navigate('EditExam', { examId: exam.id, courseId })}
                      activeOpacity={0.7}
                    >
                      <Text style={{ fontSize: 14, marginRight: 6 }}>✏️</Text>
                      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>
                        {t('instructor.exams.edit') || 'Düzenle'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: '#34C759',
                        borderRadius: 8,
                        padding: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onPress={() => navigation.navigate('Scanner', { examId: exam.id, examTitle: exam.title })}
                      activeOpacity={0.7}
                    >
                      <Text style={{ fontSize: 14, marginRight: 6 }}>📷</Text>
                      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>
                        {t('home.scanOptical') || 'Optik Oku'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          ))
        ) : (
          <View style={dynamicStyles.empty}>
            <Text style={dynamicStyles.emptyText}>{t('instructor.exams.noExams')}</Text>
          </View>
        )}
      </View>

      {/* Zoom Link Modal */}
      <Modal
        visible={zoomModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setZoomModalVisible(false)}
      >
        <View style={dynamicStyles.modalOverlay}>
          <View style={dynamicStyles.modalContent}>
            <Text style={dynamicStyles.modalTitle}>
              🎥 {t('course.zoomLink') || 'Zoom Linki'}
            </Text>
            <TextInput
              style={dynamicStyles.modalInput}
              value={zoomLink}
              onChangeText={setZoomLink}
              placeholder={t('course.zoomLinkPlaceholder') || 'https://zoom.us/j/...'}
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <View style={dynamicStyles.modalButtons}>
              <TouchableOpacity
                style={[dynamicStyles.modalButton, dynamicStyles.modalCancelButton]}
                onPress={() => setZoomModalVisible(false)}
                disabled={savingZoom}
              >
                <Text style={dynamicStyles.modalCancelText}>
                  {t('common.cancel') || 'İptal'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[dynamicStyles.modalButton, dynamicStyles.modalSaveButton]}
                onPress={handleSaveZoom}
                disabled={savingZoom}
              >
                {savingZoom ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={dynamicStyles.modalSaveText}>
                    {t('common.save') || 'Kaydet'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

export default CourseDetailScreen;
