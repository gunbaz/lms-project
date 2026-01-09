import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { getContents, deleteContent } from '../services/weekService';
import { getAssignments, deleteAssignment } from '../services/assignmentService';
import { BACKEND_BASE_URL } from '../services/api';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

const WeekDetailScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const { weekId, weekNumber, courseId, courseName } = route.params;
  const [contents, setContents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, [weekId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [contentsData, assignmentsData] = await Promise.all([
        getContents(weekId),
        getAssignments(weekId),
      ]);
      setContents(contentsData);
      setAssignments(assignmentsData);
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

  const handlePDFPress = async (content) => {
    if (!content.file_path) {
      Alert.alert(t('common.error'), t('content.pdfNotFound'));
      return;
    }

    // PDF'i tarayıcıda aç
    try {
      // Token'ı AsyncStorage'dan al ve URL'e ekle
      const { getToken } = require('../services/authService');
      const token = await getToken();
      const pdfUrl = token 
        ? `${BACKEND_BASE_URL}${content.file_path}?token=${token}`
        : `${BACKEND_BASE_URL}${content.file_path}`;
      
      // Tarayıcıda aç
      const canOpen = await Linking.canOpenURL(pdfUrl);
      if (canOpen) {
        await Linking.openURL(pdfUrl);
      } else {
        Alert.alert(t('common.error'), t('content.pdfOpenError') || 'PDF açılamadı');
      }
    } catch (error) {
      console.error('PDF açılırken hata:', error);
      Alert.alert(t('common.error'), t('content.pdfOpenError') || 'PDF açılırken bir hata oluştu');
    }
  };

  const handleVideoPress = async (content) => {
    if (!content.file_path) {
      Alert.alert(t('common.error'), t('content.videoNotFound'));
      return;
    }

    // Video'yu oynat
    try {
      // Token'ı AsyncStorage'dan al ve URL'e ekle
      const { getToken } = require('../services/authService');
      const token = await getToken();
      const videoUrl = token 
        ? `${BACKEND_BASE_URL}${content.file_path}?token=${token}`
        : `${BACKEND_BASE_URL}${content.file_path}`;
      
      navigation.navigate('VideoPlayer', {
        videoUrl,
        title: content.title,
      });
    } catch (error) {
      Alert.alert(t('common.error'), t('content.videoOpenError'));
    }
  };

  const handleYouTubePress = (content) => {
    if (!content.youtube_url) {
      Alert.alert(t('common.error'), t('content.youtubeNotFound'));
      return;
    }

    Linking.openURL(content.youtube_url).catch((err) => {
      Alert.alert(t('common.error'), t('content.youtubeOpenError'));
    });
  };

  const handleAddPDF = () => {
    navigation.navigate('AddPDF', { weekId, courseId });
  };

  const handleAddVideo = () => {
    navigation.navigate('AddVideo', { weekId, courseId });
  };

  const handleAddAssignment = () => {
    navigation.navigate('AddAssignment', { weekId, courseId, courseName });
  };

  const handleDeleteContent = async (contentId, contentTitle) => {
    Alert.alert(
      t('content.deleteContent'),
      t('content.deleteContentConfirm', { title: contentTitle }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteContent(contentId);
              await loadData();
              Alert.alert(t('common.success'), t('content.deleteContentSuccess'));
            } catch (error) {
              Alert.alert(t('common.error'), error);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAssignment = async (assignmentId, assignmentTitle) => {
    Alert.alert(
      t('assignment.delete'),
      t('assignment.deleteConfirm', { title: assignmentTitle }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAssignment(assignmentId);
              await loadData();
              Alert.alert(t('common.success'), t('assignment.deleteSuccess'));
            } catch (error) {
              Alert.alert(t('common.error'), error);
            }
          },
        },
      ]
    );
  };

  const handleAssignmentPress = (assignment) => {
    if (user?.role === 'student') {
      navigation.navigate('SubmitAssignment', { assignmentId: assignment.id, assignment });
    } else {
      navigation.navigate('AssignmentSubmissions', { assignmentId: assignment.id, assignment });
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
    header: {
      marginBottom: 24,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 16,
      marginTop: 24,
    },
    addButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      marginBottom: 16,
    },
    addButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    contentCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    contentHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 8,
    },
    contentTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      flex: 1,
    },
    contentIcon: {
      fontSize: 24,
      marginRight: 12,
    },
    assignmentCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    assignmentTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    assignmentMeta: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: 4,
    },
    dueDate: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.error,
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
      contentContainerStyle={dynamicStyles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <View style={dynamicStyles.header}>
        <Text style={dynamicStyles.headerTitle}>
          {t('weeks.week')} {weekNumber}
        </Text>
      </View>

      {/* İçerikler */}
      <Text style={dynamicStyles.sectionTitle}>{t('content.title')}</Text>

      {isInstructor && (
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <TouchableOpacity
            style={[dynamicStyles.addButton, { flex: 1, minWidth: '48%' }]}
            onPress={handleAddPDF}
            activeOpacity={0.7}
          >
            <Text style={dynamicStyles.addButtonText}>📄 {t('content.addPDF')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[dynamicStyles.addButton, { flex: 1, minWidth: '48%' }]}
            onPress={handleAddVideo}
            activeOpacity={0.7}
          >
            <Text style={dynamicStyles.addButtonText}>🎥 {t('content.addVideo')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {contents.length > 0 ? (
        contents.map((content) => (
          <TouchableOpacity
            key={content.id}
            style={dynamicStyles.contentCard}
            onPress={() => {
              if (content.content_type === 'pdf') {
                handlePDFPress(content);
              } else if (content.content_type === 'video') {
                handleVideoPress(content);
              } else {
                handleYouTubePress(content);
              }
            }}
            activeOpacity={0.7}
          >
            <View style={dynamicStyles.contentHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Text style={dynamicStyles.contentIcon}>
                  {content.content_type === 'pdf' ? '📄' : '🎥'}
                </Text>
                <Text style={dynamicStyles.contentTitle}>{content.title}</Text>
              </View>
              {isInstructor && (
                <TouchableOpacity
                  onPress={() => handleDeleteContent(content.id, content.title)}
                  style={{ padding: 4 }}
                >
                  <Text style={{ color: '#ff3b30', fontSize: 16 }}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              {content.content_type === 'pdf' 
                ? t('content.pdf') 
                : content.content_type === 'video' 
                ? t('content.video') 
                : t('content.youtube')}
            </Text>
          </TouchableOpacity>
        ))
      ) : (
        <View style={dynamicStyles.empty}>
          <Text style={dynamicStyles.emptyText}>{t('content.noContents')}</Text>
        </View>
      )}

      {/* Ödevler */}
      <Text style={dynamicStyles.sectionTitle}>{t('assignment.title')}</Text>

      {isInstructor && (
        <TouchableOpacity
          style={dynamicStyles.addButton}
          onPress={handleAddAssignment}
          activeOpacity={0.7}
        >
          <Text style={dynamicStyles.addButtonText}>{t('assignment.add')}</Text>
        </TouchableOpacity>
      )}

      {assignments.length > 0 ? (
        assignments.map((assignment) => {
          const dueDate = new Date(assignment.due_date);
          const now = new Date();
          const isExpired = now > dueDate;

          return (
            <TouchableOpacity
              key={assignment.id}
              style={dynamicStyles.assignmentCard}
              onPress={() => handleAssignmentPress(assignment)}
              activeOpacity={0.7}
            >
              <View style={dynamicStyles.contentHeader}>
                <Text style={dynamicStyles.assignmentTitle}>{assignment.title}</Text>
                {isInstructor && (
                  <TouchableOpacity
                    onPress={() => handleDeleteAssignment(assignment.id, assignment.title)}
                    style={{ padding: 4 }}
                  >
                    <Text style={{ color: '#ff3b30', fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
              {assignment.description && (
                <Text style={dynamicStyles.assignmentMeta}>{assignment.description}</Text>
              )}
              <Text style={[dynamicStyles.assignmentMeta, isExpired && dynamicStyles.dueDate]}>
                {t('assignment.dueDate')}: {dueDate.toLocaleDateString('tr-TR')} {dueDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                {isExpired && ` (${t('assignment.expired')})`}
              </Text>
            </TouchableOpacity>
          );
        })
      ) : (
        <View style={dynamicStyles.empty}>
          <Text style={dynamicStyles.emptyText}>{t('assignment.noAssignments')}</Text>
        </View>
      )}
    </ScrollView>
  );
};

export default WeekDetailScreen;

