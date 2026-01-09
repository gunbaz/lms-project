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
import { ThemeContext } from '../context/ThemeContext';
import { createAssignment } from '../services/assignmentService';
import { 
  sendNewAssignmentNotification, 
  scheduleAssignmentReminder 
} from '../services/notificationService';
import DateTimePicker from '@react-native-community/datetimepicker';
import Input from '../components/Input';
import Button from '../components/Button';

const AddAssignmentScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { weekId, courseId, courseName } = route.params;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)); // 7 gün sonra
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('assignment.titleRequired'));
      return;
    }

    if (dueDate < new Date()) {
      Alert.alert(t('common.error'), t('assignment.dueDatePast'));
      return;
    }

    try {
      setLoading(true);
      const result = await createAssignment(weekId, {
        title: title.trim(),
        description: description.trim() || null,
        due_date: dueDate.toISOString(),
      });

      // Yeni ödev bildirimi gönder
      try {
        await sendNewAssignmentNotification(
          title.trim(),
          courseName || t('assignment.title'),
          dueDate
        );

        // 24 saat önce hatırlatma bildirimi zamanla
        if (result?.assignment?.id) {
          await scheduleAssignmentReminder(
            title.trim(),
            courseName || t('assignment.title'),
            dueDate,
            result.assignment.id,
            24
          );
        }
      } catch (notifError) {
        console.log('Bildirim gönderilirken hata:', notifError);
        // Bildirim hatası ödev oluşturmayı etkilememeli
      }

      Alert.alert(
        t('common.success'),
        t('assignment.createSuccess'),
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
    dateButton: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 20,
    },
    dateButtonText: {
      fontSize: 16,
      color: colors.text,
      marginBottom: 4,
    },
    dateValue: {
      fontSize: 18,
      fontWeight: '600',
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
        <Text style={dynamicStyles.title}>{t('assignment.add')}</Text>

        <Input
          label={t('assignment.title')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('assignment.titlePlaceholder')}
          accessibilityLabel={t('assignment.title')}
        />

        <Input
          label={t('assignment.description')}
          value={description}
          onChangeText={setDescription}
          placeholder={t('assignment.descriptionPlaceholder')}
          multiline
          numberOfLines={4}
          style={{ minHeight: 100 }}
          accessibilityLabel={t('assignment.description')}
        />

        <TouchableOpacity
          style={dynamicStyles.dateButton}
          onPress={() => setShowDatePicker(true)}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={t('assignment.selectDueDate')}
        >
          <Text style={dynamicStyles.dateButtonText}>{t('assignment.dueDate')}</Text>
          <Text style={dynamicStyles.dateValue}>
            {dueDate.toLocaleDateString('tr-TR')} {dueDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={dueDate}
            mode="datetime"
            is24Hour={true}
            display="default"
            onChange={(event, selectedDate) => {
              setShowDatePicker(false);
              if (selectedDate) {
                setDueDate(selectedDate);
              }
            }}
          />
        )}

        <Button
          title={t('assignment.create')}
          onPress={handleCreate}
          loading={loading}
          disabled={!title.trim()}
          style={{ marginTop: 24 }}
          accessibilityLabel={t('assignment.create')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AddAssignmentScreen;

