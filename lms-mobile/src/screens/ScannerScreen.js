/**
 * ScannerScreen - Optik Form Okuyucu
 * Kamera ile fotoğraf çek, OMR API'ye gönder, sonuçları göster
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { processOMR, checkOMRService, formatAnswers, checkAnswers } from '../services/omrService';

export default function ScannerScreen({ navigation, route }) {
  // Route params'dan examId ve examTitle al
  const { examId, examTitle } = route.params || {};
  
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedImage, setCapturedImage] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [serviceOnline, setServiceOnline] = useState(false);
  const [checking, setChecking] = useState(false);
  const [gradeResult, setGradeResult] = useState(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const cameraRef = useRef(null);

  // Servis kontrolü
  useEffect(() => {
    checkService();
  }, []);

  const checkService = async () => {
    const online = await checkOMRService();
    setServiceOnline(online);
    if (!online) {
      Alert.alert(
        'Bağlantı Hatası',
        'OMR servisi çalışmıyor. Backend\'in açık olduğundan emin ol.',
        [{ text: 'Tekrar Dene', onPress: checkService }]
      );
    }
  };

  // Kamera izni kontrolü
  if (!permission) {
    return <View style={styles.container}><ActivityIndicator size="large" /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Kamera izni gerekli</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>İzin Ver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Fotoğraf çek
  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: true,
        });
        setCapturedImage(photo.uri);
        setImageBase64(photo.base64);
        setResults(null);
      } catch (error) {
        Alert.alert('Hata', 'Fotoğraf çekilemedi: ' + error.message);
      }
    }
  };

  // Galeriden seç
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setCapturedImage(result.assets[0].uri);
      setImageBase64(result.assets[0].base64);
      setResults(null);
    }
  };

  // OMR işle
  const processImage = async () => {
    if (!capturedImage || !imageBase64) {
      Alert.alert('Hata', 'Fotoğraf verisi bulunamadı');
      return;
    }

    setProcessing(true);
    try {
      // API'ye gönder
      const result = await processOMR(imageBase64);

      if (result.success) {
        setResults(result);
      } else {
        Alert.alert('Hata', result.error || 'OMR işleme başarısız');
      }
    } catch (error) {
      Alert.alert('Hata', error.message);
    } finally {
      setProcessing(false);
    }
  };

  // Yeniden başla
  const reset = () => {
    setCapturedImage(null);
    setImageBase64(null);
    setResults(null);
    setGradeResult(null);
    setShowGradeModal(false);
  };

  // Cevapları kontrol et
  const handleCheckAnswers = async () => {
    if (!examId) {
      Alert.alert('Hata', 'Sınav seçilmedi. Lütfen bir sınav üzerinden optik tarama yapın.');
      return;
    }

    if (!results || !results.answers) {
      Alert.alert('Hata', 'Önce formu okutun');
      return;
    }

    setChecking(true);
    try {
      const checkResult = await checkAnswers(examId, results.answers);
      
      if (checkResult.success) {
        setGradeResult(checkResult);
        setShowGradeModal(true);
      } else {
        Alert.alert('Hata', checkResult.error || 'Cevaplar kontrol edilemedi');
      }
    } catch (error) {
      Alert.alert('Hata', error.message);
    } finally {
      setChecking(false);
    }
  };

  // Puan modalı
  const renderGradeModal = () => {
    if (!gradeResult) return null;

    return (
      <Modal
        visible={showGradeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowGradeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>📊 Sınav Sonucu</Text>
            {examTitle && <Text style={styles.examTitleText}>{examTitle}</Text>}
            
            {/* Puan */}
            <View style={styles.scoreCircle}>
              <Text style={styles.scoreNumber}>{gradeResult.score}</Text>
              <Text style={styles.scoreLabel}>Puan</Text>
            </View>
            
            {/* İstatistikler */}
            <View style={styles.gradeStatsRow}>
              <View style={[styles.gradeStatBox, styles.correctBox]}>
                <Text style={styles.gradeStatNumber}>{gradeResult.correctCount}</Text>
                <Text style={styles.gradeStatLabel}>Doğru</Text>
              </View>
              <View style={[styles.gradeStatBox, styles.wrongBox]}>
                <Text style={styles.gradeStatNumber}>{gradeResult.wrongCount}</Text>
                <Text style={styles.gradeStatLabel}>Yanlış</Text>
              </View>
              <View style={[styles.gradeStatBox, styles.emptyBox]}>
                <Text style={styles.gradeStatNumber}>{gradeResult.emptyCount}</Text>
                <Text style={styles.gradeStatLabel}>Boş</Text>
              </View>
            </View>

            {/* Detaylı cevaplar */}
            <Text style={styles.detailsTitle}>Detaylı Sonuçlar</Text>
            <ScrollView style={styles.detailsScroll}>
              <View style={styles.detailsGrid}>
                {gradeResult.details.map((item) => (
                  <View 
                    key={item.question} 
                    style={[
                      styles.detailItem,
                      item.status === 'correct' && styles.detailCorrect,
                      item.status === 'wrong' && styles.detailWrong,
                      item.status === 'empty' && styles.detailEmpty,
                    ]}
                  >
                    <Text style={styles.detailQuestion}>S{item.question}</Text>
                    <Text style={styles.detailAnswer}>
                      {item.studentAnswer} {item.status === 'correct' ? '✓' : item.status === 'wrong' ? `→${item.correctAnswer}` : ''}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            <TouchableOpacity 
              style={styles.closeModalButton} 
              onPress={() => setShowGradeModal(false)}
            >
              <Text style={styles.closeModalButtonText}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  // Sonuç gösterimi
  const renderResults = () => {
    if (!results) return null;

    const answers = formatAnswers(results);

    return (
      <View style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>📋 Sonuçlar</Text>
        
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{results.answeredCount}</Text>
            <Text style={styles.statLabel}>Cevaplanan</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{results.totalQuestions}</Text>
            <Text style={styles.statLabel}>Toplam Soru</Text>
          </View>
        </View>

        <View style={styles.answersGrid}>
          {answers.map((item) => (
            <View 
              key={item.questionNumber} 
              style={[
                styles.answerItem,
                item.status === 'empty' && styles.answerEmpty,
                item.status === 'multiple' && styles.answerMultiple,
              ]}
            >
              <Text style={styles.questionNum}>S{item.questionNumber}</Text>
              <Text style={styles.answerText}>
                {item.status === 'empty' ? '-' : 
                 item.status === 'multiple' ? 'X' : item.answer}
              </Text>
            </View>
          ))}
        </View>

        {/* Cevapları Kontrol Et Butonu */}
        {examId && (
          <TouchableOpacity 
            style={styles.checkButton} 
            onPress={handleCheckAnswers}
            disabled={checking}
          >
            {checking ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.checkButtonText}>✅ Cevapları Kontrol Et</Text>
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.resetButton} onPress={reset}>
          <Text style={styles.resetButtonText}>Yeni Tarama</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // Ana render
  return (
    <View style={styles.container}>
      {/* Puan Modalı */}
      {renderGradeModal()}

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>📷 Optik Okuyucu</Text>
          {examTitle && <Text style={styles.headerSubtitle}>{examTitle}</Text>}
        </View>
        <View style={[styles.statusDot, serviceOnline ? styles.online : styles.offline]} />
      </View>

      {/* Kamera veya Önizleme */}
      {!capturedImage ? (
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
          >
            {/* Kılavuz çerçeve */}
            <View style={styles.guideFrame}>
              <Text style={styles.guideText}>Formu çerçeve içine hizala</Text>
            </View>
          </CameraView>

          <View style={styles.cameraButtons}>
            <TouchableOpacity style={styles.galleryButton} onPress={pickImage}>
              <Text style={styles.galleryButtonText}>🖼️ Galeri</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
              <View style={styles.captureInner} />
            </TouchableOpacity>
            
            <View style={styles.placeholder} />
          </View>
        </View>
      ) : (
        <ScrollView style={styles.previewContainer}>
          <Image source={{ uri: capturedImage }} style={styles.previewImage} />
          
          {processing ? (
            <View style={styles.processingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.processingText}>İşleniyor...</Text>
            </View>
          ) : results ? (
            renderResults()
          ) : (
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.processButton} onPress={processImage}>
                <Text style={styles.processButtonText}>🔍 Formu Oku</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.retakeButton} onPress={reset}>
                <Text style={styles.retakeButtonText}>↩️ Tekrar Çek</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 50,
    backgroundColor: '#16213e',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  online: {
    backgroundColor: '#4ade80',
  },
  offline: {
    backgroundColor: '#ef4444',
  },
  message: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 40,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  guideFrame: {
    flex: 1,
    margin: 30,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    borderRadius: 10,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 20,
  },
  guideText: {
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 5,
  },
  cameraButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#16213e',
  },
  galleryButton: {
    padding: 15,
  },
  galleryButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
  },
  placeholder: {
    width: 50,
  },
  previewContainer: {
    flex: 1,
  },
  previewImage: {
    width: '100%',
    height: 400,
    resizeMode: 'contain',
    backgroundColor: '#000',
  },
  processingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  processingText: {
    color: '#fff',
    marginTop: 15,
    fontSize: 16,
  },
  actionButtons: {
    padding: 20,
    gap: 15,
  },
  processButton: {
    backgroundColor: '#007AFF',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  processButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  retakeButton: {
    backgroundColor: '#374151',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  retakeButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  resultsContainer: {
    padding: 20,
  },
  resultsTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 30,
    marginBottom: 25,
  },
  statBox: {
    alignItems: 'center',
    backgroundColor: '#16213e',
    padding: 15,
    borderRadius: 12,
    minWidth: 100,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4ade80',
  },
  statLabel: {
    color: '#9ca3af',
    marginTop: 5,
  },
  answersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 25,
  },
  answerItem: {
    backgroundColor: '#16213e',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    minWidth: 60,
    borderWidth: 2,
    borderColor: '#4ade80',
  },
  answerEmpty: {
    borderColor: '#6b7280',
    opacity: 0.6,
  },
  answerMultiple: {
    borderColor: '#ef4444',
  },
  questionNum: {
    color: '#9ca3af',
    fontSize: 12,
  },
  answerText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 5,
  },
  resetButton: {
    backgroundColor: '#007AFF',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkButton: {
    backgroundColor: '#10b981',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  checkButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // Modal stilleri
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 5,
  },
  examTitleText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 20,
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#16213e',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 20,
    borderWidth: 4,
    borderColor: '#4ade80',
  },
  scoreNumber: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#4ade80',
  },
  scoreLabel: {
    fontSize: 14,
    color: '#9ca3af',
  },
  gradeStatsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 15,
    marginBottom: 20,
  },
  gradeStatBox: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    minWidth: 80,
  },
  correctBox: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
    borderWidth: 1,
    borderColor: '#4ade80',
  },
  wrongBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  emptyBox: {
    backgroundColor: 'rgba(156, 163, 175, 0.2)',
    borderWidth: 1,
    borderColor: '#6b7280',
  },
  gradeStatNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  gradeStatLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  detailsScroll: {
    maxHeight: 200,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailItem: {
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 55,
    backgroundColor: '#16213e',
  },
  detailCorrect: {
    borderWidth: 2,
    borderColor: '#4ade80',
  },
  detailWrong: {
    borderWidth: 2,
    borderColor: '#ef4444',
  },
  detailEmpty: {
    borderWidth: 2,
    borderColor: '#6b7280',
    opacity: 0.6,
  },
  detailQuestion: {
    fontSize: 10,
    color: '#9ca3af',
  },
  detailAnswer: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 2,
  },
  closeModalButton: {
    backgroundColor: '#374151',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 15,
  },
  closeModalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
