import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { getSubmissions } from '../services/assignmentService';

const AssignmentSubmissionsScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { assignmentId, assignment } = route.params;
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSubmissions();
  }, [assignmentId]);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      const submissionsData = await getSubmissions(assignmentId);
      setSubmissions(submissionsData);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSubmissions();
    setRefreshing(false);
  };

  const handleViewFile = () => {
    // Öğretmen mobilde ödev dosyasını görüntüleyemez
    // Web veya desktop uygulamasından bakmalı
    Alert.alert(
      t('assignment.viewOnWeb'),
      t('assignment.viewOnWebMessage'),
      [
        { text: t('common.ok'), style: 'default' },
      ]
    );
  };

  const renderSubmissionItem = ({ item }) => {
    const dynamicStyles = StyleSheet.create({
      submissionCard: {
        backgroundColor: colors.card,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.border,
      },
      header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8,
      },
      studentName: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
        flex: 1,
      },
      lateBadge: {
        backgroundColor: colors.error,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
        marginLeft: 8,
      },
      lateText: {
        fontSize: 12,
        color: '#fff',
        fontWeight: '600',
      },
      submittedAt: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 8,
      },
      downloadButton: {
        backgroundColor: colors.primary,
        borderRadius: 8,
        padding: 12,
        alignItems: 'center',
      },
      downloadButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
      },
    });

    return (
      <View style={dynamicStyles.submissionCard}>
        <View style={dynamicStyles.header}>
          <Text style={dynamicStyles.studentName}>{item.student_name}</Text>
          {item.is_late && (
            <View style={dynamicStyles.lateBadge}>
              <Text style={dynamicStyles.lateText}>{t('assignment.late')}</Text>
            </View>
          )}
        </View>
        <Text style={dynamicStyles.submittedAt}>
          {t('assignment.submittedAt')}: {new Date(item.submitted_at).toLocaleString('tr-TR')}
        </Text>
        <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 12 }}>
          {item.student_email}
        </Text>
        <TouchableOpacity
          style={dynamicStyles.downloadButton}
          onPress={handleViewFile}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('assignment.viewFile')}
        >
          <Text style={dynamicStyles.downloadButtonText}>
            📄 {t('assignment.viewFile')}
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
    content: {
      padding: 16,
    },
    header: {
      marginBottom: 20,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 8,
    },
    assignmentTitle: {
      fontSize: 18,
      color: colors.textSecondary,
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
    <View style={dynamicStyles.container}>
      <View style={dynamicStyles.content}>
        <View style={dynamicStyles.header}>
          <Text style={dynamicStyles.headerTitle}>{t('assignment.submissions')}</Text>
          <Text style={dynamicStyles.assignmentTitle}>{assignment.title}</Text>
        </View>
      </View>

      <FlatList
        data={submissions}
        renderItem={renderSubmissionItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={dynamicStyles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={dynamicStyles.empty}>
            <Text style={dynamicStyles.emptyText}>{t('assignment.noSubmissions')}</Text>
          </View>
        }
      />
    </View>
  );
};

export default AssignmentSubmissionsScreen;

