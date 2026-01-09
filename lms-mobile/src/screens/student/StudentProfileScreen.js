import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { getProfile } from '../../services/studentService';

const StudentProfileScreen = () => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await getProfile();
      setProfile(data.profile);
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
    card: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 16,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    infoRowLast: {
      borderBottomWidth: 0,
    },
    infoLabel: {
      fontSize: 14,
      color: colors.textSecondary,
      flex: 1,
    },
    infoValue: {
      fontSize: 14,
      color: colors.text,
      fontWeight: '600',
      flex: 1,
      textAlign: 'right',
    },
  });

  if (loading) {
    return (
      <View style={[dynamicStyles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={dynamicStyles.container}>
        <Text style={{ color: colors.text, textAlign: 'center', padding: 20 }}>
          {t('student.profile.noData')}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={dynamicStyles.container}>
      <View style={dynamicStyles.content}>
        <View style={dynamicStyles.card}>
          <Text style={dynamicStyles.cardTitle}>
            {t('student.profile.personalInfo')}
          </Text>
          <View style={dynamicStyles.infoRow}>
            <Text style={dynamicStyles.infoLabel}>
              {t('auth.name')}
            </Text>
            <Text style={dynamicStyles.infoValue}>{profile.name}</Text>
          </View>
          <View style={dynamicStyles.infoRow}>
            <Text style={dynamicStyles.infoLabel}>
              {t('auth.email')}
            </Text>
            <Text style={dynamicStyles.infoValue}>{profile.email}</Text>
          </View>
          <View style={dynamicStyles.infoRow}>
            <Text style={dynamicStyles.infoLabel}>
              {t('roles.role')}
            </Text>
            <Text style={dynamicStyles.infoValue}>
              {t(`roles.${profile.role}`)}
            </Text>
          </View>
          <View style={[dynamicStyles.infoRow, dynamicStyles.infoRowLast]}>
            <Text style={dynamicStyles.infoLabel}>
              {t('student.profile.registrationDate')}
            </Text>
            <Text style={dynamicStyles.infoValue}>
              {new Date(profile.registrationDate).toLocaleDateString()}
            </Text>
          </View>
        </View>

        <View style={dynamicStyles.card}>
          <Text style={dynamicStyles.cardTitle}>
            {t('student.profile.statistics')}
          </Text>
          <View style={[dynamicStyles.infoRow, dynamicStyles.infoRowLast]}>
            <Text style={dynamicStyles.infoLabel}>
              {t('student.profile.totalExams')}
            </Text>
            <Text style={dynamicStyles.infoValue}>
              {profile.totalExams || 0}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

export default StudentProfileScreen;

