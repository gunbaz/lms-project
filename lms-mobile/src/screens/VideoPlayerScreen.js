import React, { useState, useRef, useEffect, useContext, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  ScrollView,
  Modal,
  Platform,
  Animated,
} from 'react-native';
import { Video, ResizeMode, Audio } from 'expo-av';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { getToken } from '../services/authService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Speed options for playback
const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

// Sample subtitles format (VTT-like structure)
const parseSubtitles = (subtitlesData) => {
  if (!subtitlesData || !Array.isArray(subtitlesData)) return [];
  return subtitlesData.map((item) => ({
    start: item.start,
    end: item.end,
    text: item.text,
  }));
};

const VideoPlayerScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors, isDarkMode } = useContext(ThemeContext);
  
  // Video data from route params
  const {
    videoUrl,
    title = '',
    subtitles = [],
    poster = null,
  } = route.params || {};

  // Refs
  const videoRef = useRef(null);
  const controlsTimeout = useRef(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // State
  const [status, setStatus] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showSubtitleModal, setShowSubtitleModal] = useState(false);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [currentSubtitle, setCurrentSubtitle] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1.0);
  const [error, setError] = useState(null);
  const [videoSource, setVideoSource] = useState(null);

  // Parse subtitles on mount - useMemo to prevent unnecessary re-renders
  const parsedSubtitlesMemo = useMemo(() => parseSubtitles(subtitles), [subtitles]);

  // Load token and set video source with headers
  useEffect(() => {
    const loadVideoSource = async () => {
      try {
        const token = await getToken();
        setVideoSource({
          uri: videoUrl,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      } catch (error) {
        console.error('Token yüklenirken hata:', error);
        setVideoSource({ uri: videoUrl });
      }
    };
    if (videoUrl) {
      loadVideoSource();
    }
  }, [videoUrl]);

  // Audio mode setup for background playback
  useEffect(() => {
    const setupAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      } catch (err) {
        console.error('Audio setup error:', err);
      }
    };
    setupAudio();
  }, []);

  // Update subtitle based on current position
  useEffect(() => {
    if (!subtitlesEnabled || !status.positionMillis || parsedSubtitlesMemo.length === 0) {
      setCurrentSubtitle('');
      return;
    }

    const currentTime = status.positionMillis / 1000;
    const activeSubtitle = parsedSubtitlesMemo.find(
      (sub) => currentTime >= sub.start && currentTime <= sub.end
    );
    setCurrentSubtitle(activeSubtitle ? activeSubtitle.text : '');
  }, [status.positionMillis, subtitlesEnabled, parsedSubtitlesMemo]);

  // Auto-hide controls
  useEffect(() => {
    if (showControls && status.isPlaying) {
      startControlsTimer();
    }
    return () => clearControlsTimeout();
  }, [showControls, status.isPlaying, startControlsTimer, clearControlsTimeout]);

  const clearControlsTimeout = useCallback(() => {
    if (controlsTimeout.current) {
      clearTimeout(controlsTimeout.current);
      controlsTimeout.current = null;
    }
  }, []);

  const fadeOutControls = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setShowControls(false));
  }, [fadeAnim]);

  const fadeInControls = useCallback(() => {
    setShowControls(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const startControlsTimer = useCallback(() => {
    clearControlsTimeout();
    controlsTimeout.current = setTimeout(() => {
      fadeOutControls();
    }, 4000);
  }, [clearControlsTimeout, fadeOutControls]);

  const toggleControls = () => {
    if (showControls) {
      fadeOutControls();
    } else {
      fadeInControls();
      if (status.isPlaying) {
        startControlsTimer();
      }
    }
  };

  // Video control functions
  const handlePlayPause = async () => {
    if (!videoRef.current) return;
    
    if (status.isPlaying) {
      await videoRef.current.pauseAsync();
    } else {
      await videoRef.current.playAsync();
    }
    startControlsTimer();
  };

  const handleSeek = async (seconds) => {
    if (!videoRef.current || !status.positionMillis) return;
    
    const newPosition = Math.max(
      0,
      Math.min(status.durationMillis || 0, status.positionMillis + seconds * 1000)
    );
    await videoRef.current.setPositionAsync(newPosition);
    startControlsTimer();
  };

  const handleSpeedChange = async (speed) => {
    if (!videoRef.current) return;
    
    setPlaybackSpeed(speed);
    await videoRef.current.setRateAsync(speed, true);
    setShowSpeedModal(false);
    startControlsTimer();
  };

  const handleVolumeToggle = async () => {
    if (!videoRef.current) return;
    
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    await videoRef.current.setIsMutedAsync(newMuted);
    startControlsTimer();
  };

  const handleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
    StatusBar.setHidden(!isFullscreen);
    startControlsTimer();
  };

  const handleSliderChange = async (value) => {
    if (!videoRef.current) return;
    await videoRef.current.setPositionAsync(value);
    startControlsTimer();
  };

  // Format time helper
  const formatTime = (millis) => {
    if (!millis) return '00:00';
    const totalSeconds = Math.floor(millis / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Progress percentage
  const progress = status.durationMillis
    ? (status.positionMillis / status.durationMillis) * 100
    : 0;

  // Handle playback status update - useCallback to prevent infinite loops
  const handlePlaybackStatusUpdate = useCallback((playbackStatus) => {
    // Update status - expo-av calls this frequently, so we need to update
    setStatus(playbackStatus);
    
    // Only update loading/error states when they change
    if (playbackStatus.isLoaded && isLoading) {
      setIsLoading(false);
      setError(null);
    }
    
    if (playbackStatus.error && !playbackStatus.error.message?.includes('already')) {
      setError(playbackStatus.error);
      setIsLoading(false);
    }
  }, [isLoading]);

  // Handle video load - useCallback to prevent re-renders
  const handleVideoLoad = useCallback(() => {
    setIsLoading(false);
    setError(null);
  }, []);

  // Handle video error - useCallback to prevent re-renders
  const handleVideoError = useCallback((err) => {
    console.error('Video error:', err);
    let errorMessage = t('videoPlayer.loadError');
    
    // Format-specific error messages
    if (err?.message?.includes('format') || err?.message?.includes('AVFoundationErrorDomain')) {
      errorMessage = t('videoPlayer.formatError') || 'Bu video formatı desteklenmiyor. Lütfen MP4 formatında bir video yükleyin.';
    } else if (err?.message?.includes('403') || err?.code === 403) {
      errorMessage = t('videoPlayer.authError') || 'Video dosyasına erişim yetkiniz yok.';
    }
    
    setError({ ...err, message: errorMessage });
    setIsLoading(false);
  }, [t]);

  // Dynamic styles
  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isFullscreen ? '#000' : colors.background,
    },
    videoContainer: {
      width: isFullscreen ? SCREEN_HEIGHT : SCREEN_WIDTH,
      height: isFullscreen ? SCREEN_WIDTH : SCREEN_WIDTH * (9 / 16),
      backgroundColor: '#000',
      justifyContent: 'center',
      alignItems: 'center',
      transform: isFullscreen ? [{ rotate: '90deg' }] : [],
    },
    video: {
      width: '100%',
      height: '100%',
    },
    controlsOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    topControls: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingTop: Platform.OS === 'ios' ? 44 : 16,
      paddingBottom: 12,
    },
    bottomControls: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
    centerControls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    controlButton: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: 'rgba(255,255,255,0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      marginHorizontal: 12,
    },
    playButton: {
      width: 70,
      height: 70,
      borderRadius: 35,
      backgroundColor: colors.primary,
    },
    controlIcon: {
      color: '#fff',
      fontSize: 24,
    },
    playIcon: {
      color: '#fff',
      fontSize: 32,
    },
    progressContainer: {
      marginBottom: 12,
    },
    progressBar: {
      height: 4,
      backgroundColor: 'rgba(255,255,255,0.3)',
      borderRadius: 2,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.primary,
      borderRadius: 2,
    },
    timeContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 6,
    },
    timeText: {
      color: '#fff',
      fontSize: 12,
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    bottomButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 8,
    },
    bottomButtonGroup: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    smallButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.2)',
      marginHorizontal: 4,
    },
    smallButtonText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: '600',
    },
    smallButtonActive: {
      backgroundColor: colors.primary,
    },
    videoTitle: {
      color: '#fff',
      fontSize: 16,
      fontWeight: 'bold',
      flex: 1,
    },
    topButton: {
      padding: 8,
    },
    topButtonText: {
      color: '#fff',
      fontSize: 20,
    },
    subtitleContainer: {
      position: 'absolute',
      bottom: 80,
      left: 16,
      right: 16,
      alignItems: 'center',
    },
    subtitleText: {
      color: '#fff',
      fontSize: 16,
      textAlign: 'center',
      backgroundColor: 'rgba(0,0,0,0.7)',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 4,
      overflow: 'hidden',
    },
    loadingContainer: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    errorText: {
      color: colors.error,
      fontSize: 16,
      textAlign: 'center',
      marginBottom: 16,
    },
    retryButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 8,
    },
    retryButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      minWidth: 250,
      maxWidth: '80%',
    },
    modalTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: 'bold',
      marginBottom: 16,
      textAlign: 'center',
    },
    modalOption: {
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderRadius: 8,
      marginVertical: 4,
    },
    modalOptionSelected: {
      backgroundColor: colors.primary,
    },
    modalOptionText: {
      color: colors.text,
      fontSize: 16,
      textAlign: 'center',
    },
    modalOptionTextSelected: {
      color: '#fff',
      fontWeight: '600',
    },
    modalCloseButton: {
      marginTop: 16,
      paddingVertical: 12,
      borderRadius: 8,
      backgroundColor: colors.border,
    },
    modalCloseText: {
      color: colors.text,
      fontSize: 16,
      textAlign: 'center',
    },
    infoContainer: {
      padding: 16,
    },
    infoTitle: {
      color: colors.text,
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 8,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 8,
    },
    infoLabel: {
      color: colors.textSecondary,
      fontSize: 14,
    },
    infoValue: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
      marginLeft: 8,
    },
  });

  // Render error state
  if (error && !status.isLoaded) {
    return (
      <View style={[dynamicStyles.container, dynamicStyles.errorContainer]}>
        <Text style={dynamicStyles.errorText}>
          {t('videoPlayer.loadError')}
        </Text>
        <TouchableOpacity
          style={dynamicStyles.retryButton}
          onPress={() => {
            setError(null);
            setIsLoading(true);
          }}
        >
          <Text style={dynamicStyles.retryButtonText}>
            {t('videoPlayer.retry')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={dynamicStyles.container}>
      <StatusBar hidden={isFullscreen} />
      
      {/* Video Container */}
      <TouchableOpacity
        activeOpacity={1}
        style={dynamicStyles.videoContainer}
        onPress={toggleControls}
      >
        {videoSource && (
          <Video
            ref={videoRef}
            source={videoSource}
            style={dynamicStyles.video}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={false}
            isLooping={false}
            isMuted={isMuted}
            volume={volume}
            rate={playbackSpeed}
            posterSource={poster ? { uri: poster } : undefined}
            usePoster={!!poster}
            onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
            onLoad={handleVideoLoad}
            onError={handleVideoError}
          />
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <View style={dynamicStyles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        )}

        {/* Subtitle Display */}
        {subtitlesEnabled && currentSubtitle && (
          <View style={dynamicStyles.subtitleContainer}>
            <Text style={dynamicStyles.subtitleText}>{currentSubtitle}</Text>
          </View>
        )}

        {/* Controls Overlay */}
        {showControls && (
          <Animated.View style={[dynamicStyles.controlsOverlay, { opacity: fadeAnim }]}>
            {/* Top Controls */}
            <View style={dynamicStyles.topControls}>
              <TouchableOpacity
                style={dynamicStyles.topButton}
                onPress={() => {
                  if (isFullscreen) {
                    handleFullscreen();
                  } else {
                    navigation.goBack();
                  }
                }}
              >
                <Text style={dynamicStyles.topButtonText}>
                  {isFullscreen ? '✕' : '←'}
                </Text>
              </TouchableOpacity>
              <Text style={dynamicStyles.videoTitle} numberOfLines={1}>
                {title}
              </Text>
              <View style={{ width: 40 }} />
            </View>

            {/* Center Controls */}
            <View style={dynamicStyles.centerControls}>
              <TouchableOpacity
                style={dynamicStyles.controlButton}
                onPress={() => handleSeek(-10)}
              >
                <Text style={dynamicStyles.controlIcon}>⟲</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[dynamicStyles.controlButton, dynamicStyles.playButton]}
                onPress={handlePlayPause}
              >
                <Text style={dynamicStyles.playIcon}>
                  {status.isPlaying ? '❚❚' : '▶'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={dynamicStyles.controlButton}
                onPress={() => handleSeek(10)}
              >
                <Text style={dynamicStyles.controlIcon}>⟳</Text>
              </TouchableOpacity>
            </View>

            {/* Bottom Controls */}
            <View style={dynamicStyles.bottomControls}>
              {/* Progress Bar */}
              <TouchableOpacity
                style={dynamicStyles.progressContainer}
                onPress={(e) => {
                  const { locationX } = e.nativeEvent;
                  const containerWidth = isFullscreen ? SCREEN_HEIGHT - 32 : SCREEN_WIDTH - 32;
                  const percentage = locationX / containerWidth;
                  const newPosition = percentage * (status.durationMillis || 0);
                  handleSliderChange(newPosition);
                }}
              >
                <View style={dynamicStyles.progressBar}>
                  <View
                    style={[dynamicStyles.progressFill, { width: `${progress}%` }]}
                  />
                </View>
                <View style={dynamicStyles.timeContainer}>
                  <Text style={dynamicStyles.timeText}>
                    {formatTime(status.positionMillis)}
                  </Text>
                  <Text style={dynamicStyles.timeText}>
                    {formatTime(status.durationMillis)}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Bottom Buttons */}
              <View style={dynamicStyles.bottomButtons}>
                <View style={dynamicStyles.bottomButtonGroup}>
                  {/* Volume */}
                  <TouchableOpacity
                    style={dynamicStyles.smallButton}
                    onPress={handleVolumeToggle}
                  >
                    <Text style={dynamicStyles.smallButtonText}>
                      {isMuted ? '🔇' : '🔊'}
                    </Text>
                  </TouchableOpacity>

                  {/* Speed */}
                  <TouchableOpacity
                    style={dynamicStyles.smallButton}
                    onPress={() => setShowSpeedModal(true)}
                  >
                    <Text style={dynamicStyles.smallButtonText}>
                      {playbackSpeed}x
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={dynamicStyles.bottomButtonGroup}>
                  {/* Subtitles */}
                  {parsedSubtitlesMemo.length > 0 && (
                    <TouchableOpacity
                      style={[
                        dynamicStyles.smallButton,
                        subtitlesEnabled && dynamicStyles.smallButtonActive,
                      ]}
                      onPress={() => setSubtitlesEnabled(!subtitlesEnabled)}
                    >
                      <Text style={dynamicStyles.smallButtonText}>CC</Text>
                    </TouchableOpacity>
                  )}

                  {/* Fullscreen */}
                  <TouchableOpacity
                    style={dynamicStyles.smallButton}
                    onPress={handleFullscreen}
                  >
                    <Text style={dynamicStyles.smallButtonText}>
                      {isFullscreen ? '⊙' : '⛶'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Animated.View>
        )}
      </TouchableOpacity>

      {/* Video Info (when not fullscreen) */}
      {!isFullscreen && (
        <ScrollView style={dynamicStyles.infoContainer}>
          <Text style={dynamicStyles.infoTitle}>{title}</Text>
          
          <View style={dynamicStyles.infoRow}>
            <Text style={dynamicStyles.infoLabel}>{t('videoPlayer.duration')}:</Text>
            <Text style={dynamicStyles.infoValue}>
              {formatTime(status.durationMillis)}
            </Text>
          </View>
          
          <View style={dynamicStyles.infoRow}>
            <Text style={dynamicStyles.infoLabel}>{t('videoPlayer.quality')}:</Text>
            <Text style={dynamicStyles.infoValue}>HD</Text>
          </View>
          
          {parsedSubtitlesMemo.length > 0 && (
            <View style={dynamicStyles.infoRow}>
              <Text style={dynamicStyles.infoLabel}>{t('videoPlayer.subtitles')}:</Text>
              <Text style={dynamicStyles.infoValue}>
                {subtitlesEnabled ? t('videoPlayer.on') : t('videoPlayer.off')}
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* Speed Selection Modal */}
      <Modal
        visible={showSpeedModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSpeedModal(false)}
      >
        <TouchableOpacity
          style={dynamicStyles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSpeedModal(false)}
        >
          <View style={dynamicStyles.modalContent}>
            <Text style={dynamicStyles.modalTitle}>
              {t('videoPlayer.playbackSpeed')}
            </Text>
            
            {SPEED_OPTIONS.map((speed) => (
              <TouchableOpacity
                key={speed}
                style={[
                  dynamicStyles.modalOption,
                  playbackSpeed === speed && dynamicStyles.modalOptionSelected,
                ]}
                onPress={() => handleSpeedChange(speed)}
              >
                <Text
                  style={[
                    dynamicStyles.modalOptionText,
                    playbackSpeed === speed && dynamicStyles.modalOptionTextSelected,
                  ]}
                >
                  {speed === 1.0 ? t('videoPlayer.normal') : `${speed}x`}
                </Text>
              </TouchableOpacity>
            ))}
            
            <TouchableOpacity
              style={dynamicStyles.modalCloseButton}
              onPress={() => setShowSpeedModal(false)}
            >
              <Text style={dynamicStyles.modalCloseText}>{t('common.close')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default VideoPlayerScreen;

