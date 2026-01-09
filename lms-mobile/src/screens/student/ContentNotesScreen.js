import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../../context/ThemeContext';
import { saveNote, getNotesByContent, deleteNote } from '../../services/contentService';

const ContentNotesScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const { contentId, content } = route.params;
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [pageNumber, setPageNumber] = useState('');
  const [timestampSeconds, setTimestampSeconds] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadNotes();
  }, [contentId]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const notesData = await getNotesByContent(contentId);
      setNotes(notesData);
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNote = async () => {
    if (!newNote.trim()) {
      Alert.alert(t('common.error'), t('content.noteTextRequired'));
      return;
    }

    try {
      setSaving(true);
      const page = pageNumber ? parseInt(pageNumber) : null;
      const timestamp = timestampSeconds ? parseInt(timestampSeconds) : null;
      await saveNote(contentId, newNote.trim(), page, timestamp);
      setNewNote('');
      setPageNumber('');
      setTimestampSeconds('');
      await loadNotes();
      Alert.alert(t('common.success'), t('content.noteSaved'));
    } catch (error) {
      Alert.alert(t('common.error'), error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    Alert.alert(
      t('content.deleteNote'),
      t('content.deleteNoteConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNote(noteId);
              await loadNotes();
              Alert.alert(t('common.success'), t('content.noteDeleted'));
            } catch (error) {
              Alert.alert(t('common.error'), error);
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
    contentInfo: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    contentTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 4,
    },
    noteForm: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    formTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 16,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      backgroundColor: colors.background,
      color: colors.text,
      minHeight: 100,
      textAlignVertical: 'top',
      marginBottom: 12,
    },
    rowInput: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 12,
    },
    smallInput: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      backgroundColor: colors.background,
      color: colors.text,
    },
    saveButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
    },
    saveButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    notesList: {
      marginTop: 8,
    },
    noteItem: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    noteHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 8,
    },
    noteMeta: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    noteText: {
      fontSize: 16,
      color: colors.text,
      lineHeight: 24,
    },
    deleteButton: {
      padding: 4,
    },
    deleteText: {
      color: '#ff3b30',
      fontSize: 16,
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={dynamicStyles.container}
    >
      <ScrollView
        style={dynamicStyles.container}
        contentContainerStyle={dynamicStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={dynamicStyles.title}>{t('content.notes')}</Text>

        {content && (
          <View style={dynamicStyles.contentInfo}>
            <Text style={dynamicStyles.contentTitle}>{content.title}</Text>
            <Text style={{ fontSize: 14, color: colors.textSecondary }}>
              {t(`content.types.${content.content_type}`)}
            </Text>
          </View>
        )}

        <View style={dynamicStyles.noteForm}>
          <Text style={dynamicStyles.formTitle}>{t('content.addNote')}</Text>

          <TextInput
            style={dynamicStyles.input}
            value={newNote}
            onChangeText={setNewNote}
            placeholder={t('content.notePlaceholder')}
            placeholderTextColor={colors.textTertiary}
            multiline
            numberOfLines={4}
            accessible={true}
            accessibilityRole="textbox"
            accessibilityLabel={t('content.noteText')}
          />

          {content?.content_type === 'pdf' && (
            <View style={dynamicStyles.rowInput}>
              <TextInput
                style={dynamicStyles.smallInput}
                value={pageNumber}
                onChangeText={setPageNumber}
                placeholder={t('content.pageNumber')}
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                accessible={true}
                accessibilityRole="textbox"
                accessibilityLabel={t('content.pageNumber')}
              />
            </View>
          )}

          {content?.content_type === 'video' && (
            <View style={dynamicStyles.rowInput}>
              <TextInput
                style={dynamicStyles.smallInput}
                value={timestampSeconds}
                onChangeText={setTimestampSeconds}
                placeholder={t('content.timestamp')}
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                accessible={true}
                accessibilityRole="textbox"
                accessibilityLabel={t('content.timestamp')}
              />
            </View>
          )}

          <TouchableOpacity
            style={dynamicStyles.saveButton}
            onPress={handleSaveNote}
            disabled={saving}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={t('content.saveNote')}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={dynamicStyles.saveButtonText}>{t('content.saveNote')}</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={{ fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 12 }}>
          {t('content.myNotes')}
        </Text>

        {notes.length > 0 ? (
          <View style={dynamicStyles.notesList}>
            {notes.map((note) => (
              <View key={note.id} style={dynamicStyles.noteItem}>
                <View style={dynamicStyles.noteHeader}>
                  <View style={{ flex: 1 }}>
                    {note.page_number && (
                      <Text style={dynamicStyles.noteMeta}>
                        {t('content.page')}: {note.page_number}
                      </Text>
                    )}
                    {note.timestamp_seconds && (
                      <Text style={dynamicStyles.noteMeta}>
                        {t('content.timestamp')}: {note.timestamp_seconds}s
                      </Text>
                    )}
                    <Text style={dynamicStyles.noteMeta}>
                      {new Date(note.created_at).toLocaleDateString('tr-TR')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={dynamicStyles.deleteButton}
                    onPress={() => handleDeleteNote(note.id)}
                  >
                    <Text style={dynamicStyles.deleteText}>✕</Text>
                  </TouchableOpacity>
                </View>
                <Text style={dynamicStyles.noteText}>{note.note_text}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={dynamicStyles.empty}>
            <Text style={dynamicStyles.emptyText}>{t('content.noNotes')}</Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ContentNotesScreen;

