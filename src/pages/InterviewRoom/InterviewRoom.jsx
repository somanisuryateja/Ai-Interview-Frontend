import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import PreInterviewScreen from './PreInterviewScreen';
import ActiveInterviewLayout from './ActiveInterviewLayout';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const VOICE_START_THRESHOLD = 0.17;
const VOICE_STOP_THRESHOLD = 0.08;
const VOICE_TRIGGER_HOLD_MS = 200;
const VOICE_SILENCE_TIMEOUT_MS = 1600;
const VOICE_COOLDOWN_MS = 350;
const VOICE_MAX_LISTEN_DURATION_MS = 10000;

const InterviewRoom = () => {
  const { interviewId } = useParams();
  const navigate = useNavigate();
  const { token, user } = useSelector((state) => state.auth);
  
  // Interview state
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Video/Audio state
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  
  // Audio visualization state
  const [audioLevel, setAudioLevel] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // Speech recognition and synthesis
  const [isListening, setIsListening] = useState(false);
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const synthRef = useRef(null);
  const aiAudioRef = useRef(null);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoiceOption, setSelectedVoiceOption] = useState('server');
  const [selectedVoiceUri, setSelectedVoiceUri] = useState(null);
  const [hasUserSelectedVoice, setHasUserSelectedVoice] = useState(false);
  const voiceActivationRef = useRef(null);
  const voiceSilenceTimeoutRef = useRef(null);
  const voiceCooldownRef = useRef(0);
  const voiceListeningStartRef = useRef(0);
  const [micTestStatus, setMicTestStatus] = useState({
    status: 'idle',
    type: 'info',
    message: ''
  });
  const [micTestHeardText, setMicTestHeardText] = useState('');
  const MIC_SAMPLE_PHRASE = 'I am ready for this interview';
  const micTestRunRef = useRef(false);

  const {
    transcript,
    listening: browserListening,
    resetTranscript,
    browserSupportsSpeechRecognition,
    finalTranscript,
    interimTranscript,
  } = useSpeechRecognition();
  const isVoiceListening = isListening || browserListening;
  
  // Streaming state
  const [streamingMessage, setStreamingMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  
  // Chat state 💬
  const [chatOpen, setChatOpen] = useState(true);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [lastHeardPhrase, setLastHeardPhrase] = useState('');
  const chatEndRef = useRef(null);
  
  // Media refs 📹🎤
  const userVideoRef = useRef(null);
  const screenShareRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  
  // Interview state
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [interviewTime, setInterviewTime] = useState(0);
  const [timerInterval, setTimerInterval] = useState(null);
  
  // Error state
  const [mediaError, setMediaError] = useState('');

  const isMicTesting = micTestStatus.status === 'testing';

  useEffect(() => {
    fetchInterview();
    return () => {
      // Cleanup on unmount
      if (timerInterval) clearInterval(timerInterval);
      stopAllMedia();
    };
  }, [interviewId]);

  // Cleanup media streams when component unmounts
  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    if (!interviewStarted || !isVoiceListening) {
      return;
    }

    const textForInput = (transcript || interimTranscript || finalTranscript || '').trim();
    setNewMessage(textForInput);
  }, [interviewStarted, isVoiceListening, interimTranscript, finalTranscript, transcript]);

  useEffect(() => {
    if (!lastHeardPhrase) {
      return;
    }

    const timer = setTimeout(() => {
      setLastHeardPhrase('');
    }, 4000);

    return () => clearTimeout(timer);
  }, [lastHeardPhrase]);

  // Update video element when stream becomes available
  useEffect(() => {
    const videoElement = userVideoRef.current;
    const stream = localStreamRef.current;
    
    if (videoElement && stream && isVideoEnabled && !isScreenSharing) {
      // Check if stream is already attached
      if (videoElement.srcObject !== stream) {
        videoElement.srcObject = stream;
      }
      videoElement.muted = true;
      videoElement.play().catch(err => console.error('Error playing video:', err));
    }
  }, [isVideoEnabled, isScreenSharing, interviewStarted]);

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }

    return () => {
      SpeechRecognition.abortListening();
      if (synthRef.current && synthRef.current.speaking) {
        synthRef.current.cancel();
      }
      if (aiAudioRef.current) {
        aiAudioRef.current.pause();
        aiAudioRef.current = null;
      }
    };
  }, []);

  // Ensure voices are loaded and cached (some browsers load them asynchronously)
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;

    const pickDefaultVoice = (voices) => {
      if (!voices || voices.length === 0) return null;

      const priorityMatchers = [
        (voice) => /google\s(us)?\senglish/i.test(voice.name),
        (voice) => /google\senglish/i.test(voice.name),
        (voice) => /microsoft\s(david|guy|mark|ryan)/i.test(voice.name),
        (voice) => /male|boy|guy|alex|john|daniel|mike/i.test(voice.name) && /en-us/i.test(voice.lang || ''),
        (voice) => /en-us/i.test(voice.lang || ''),
        (voice) => /en/i.test(voice.lang || '')
      ];

      for (const match of priorityMatchers) {
        const voice = voices.find(match);
        if (voice) {
          return voice;
        }
      }

      return voices[0];
    };

    const handleVoicesChanged = () => {
      const voices = synth.getVoices();
      setAvailableVoices(voices);

      if (!hasUserSelectedVoice) {
        const bestVoice = pickDefaultVoice(voices);
        if (bestVoice) {
          setSelectedVoiceUri(bestVoice.voiceURI);
          setSelectedVoiceOption(`browser:${bestVoice.voiceURI}`);
        } else {
          setSelectedVoiceUri(null);
          setSelectedVoiceOption('server');
        }
      }
    };

    // Call once and also on voiceschanged
    handleVoicesChanged();
    synth.addEventListener('voiceschanged', handleVoicesChanged);
    return () => {
      synth.removeEventListener('voiceschanged', handleVoicesChanged);
    };
  }, [hasUserSelectedVoice]);

  useEffect(() => {
    return () => {
      if (voiceSilenceTimeoutRef.current) {
        clearTimeout(voiceSilenceTimeoutRef.current);
        voiceSilenceTimeoutRef.current = null;
      }
      voiceActivationRef.current = null;
    };
  }, []);

  const fetchInterview = async () => {
    try {
      const response = await fetch(`${API_URL}/interviews/${interviewId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setInterview(data.interview);
      } else {
        navigate('/interviews');
      }
    } catch (error) {
      console.error('Failed to fetch interview:', error);
      navigate('/interviews');
    } finally {
      setLoading(false);
    }
  };

  const startInterview = async () => {
    setInterviewStarted(true);
    
    // Start timer
    const interval = setInterval(() => {
      setInterviewTime(prev => prev + 1);
    }, 1000);
    setTimerInterval(interval);

    // Add welcome message to chat
    setChatMessages([{
      id: Date.now(),
      sender: 'system',
      message: 'Interview started. The AI interviewer is ready.',
      timestamp: new Date()
    }]);
    
    // Request media permissions and start camera/mic
    if (isVideoEnabled || isAudioEnabled) {
      await startUserMedia();
    }
  };

  // Start user media (camera + microphone)
  const startUserMedia = async () => {
    try {
      setMediaError('');
      const constraints = {
        video: isVideoEnabled ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        } : false,
        audio: isAudioEnabled ? {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } : false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;

      // Attach stream to video element
      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
        userVideoRef.current.muted = true; // Mute to avoid echo
        userVideoRef.current.play().catch(err => console.error('Error playing video:', err));
      }

      // Set up audio level monitoring if audio is enabled
      if (isAudioEnabled && stream.getAudioTracks().length > 0) {
        setupAudioLevelMonitoring(stream);
      }
    } catch (error) {
      console.error('Error accessing media devices:', error);
      setMediaError(getMediaErrorMessage(error));
      
      // Disable media if permission denied
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setIsVideoEnabled(false);
        setIsAudioEnabled(false);
      }
    }
  };

  const isMeaningfulSpeech = useCallback((text) => {
    if (!text) return false;
    const trimmed = text.trim();
    if (!trimmed) return false;

    // Remove filler punctuation/sounds
    const alphaNumeric = trimmed.replace(/[^a-zA-Z0-9]/g, '');
    if (alphaNumeric.length >= 3) {
      return true;
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
    return words.length >= 2;
  }, []);

  // Get user-friendly error message
  const getMediaErrorMessage = (error) => {
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      return 'Camera/microphone permission denied. Please allow access and try again.';
    } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      return 'No camera or microphone found. Please connect a device and try again.';
    } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
      return 'Camera or microphone is already in use by another application.';
    } else if (error.name === 'OverconstrainedError' || error.name === 'ConstraintNotSatisfiedError') {
      return 'Camera or microphone does not support the required constraints.';
    } else {
      return `Error accessing media devices: ${error.message}`;
    }
  };

  // Set up audio level monitoring for visualization
  const setupAudioLevelMonitoring = (stream) => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      microphone.connect(analyser);
      
      const updateAudioLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
        const level = Math.min(average / 255, 1);
        setAudioLevel(level);
        setIsSpeaking(level > 0.1); // Threshold for speaking detection
        
        if (isAudioEnabled && localStreamRef.current) {
          requestAnimationFrame(updateAudioLevel);
        }
      };
      
      updateAudioLevel();
    } catch (error) {
      console.error('Error setting up audio monitoring:', error);
    }
  };

  const runMicReadinessCheck = useCallback(async () => {
    if (!navigator?.mediaDevices?.getUserMedia) {
      setMicTestStatus({
        status: 'error',
        type: 'error',
        message: 'Microphone access is not supported in this browser.'
      });
      return;
    }

    if (micTestStatus.status === 'testing') {
      return;
    }

    setMicTestHeardText('');
    micTestRunRef.current = true;
    setMicTestStatus({
      status: 'testing',
      type: 'info',
      message: `Testing your microphone… please say “${MIC_SAMPLE_PHRASE}” clearly.`
    });

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false
        }
      });

      await new Promise((resolve) => setTimeout(resolve, 250));

      const analysis = await new Promise((resolve) => {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 1024;
        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        const dataArray = new Float32Array(analyser.fftSize);
        const samples = [];
        let speechFrames = 0;
        let noiseFrames = 0;

        const durationMs = 3500;
        const startTime = performance.now();

        const capture = () => {
          analyser.getFloatTimeDomainData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i += 1) {
            sum += Math.abs(dataArray[i]);
          }
          const average = sum / dataArray.length;
          samples.push(average);

          if (average > 0.06) {
            speechFrames += 1;
          } else if (average > 0.02) {
            noiseFrames += 1;
          }

          if (performance.now() - startTime >= durationMs) {
            const avgLevel = samples.reduce((acc, value) => acc + value, 0) / samples.length;
            const peakLevel = samples.reduce((acc, value) => Math.max(acc, value), 0);
            const speechRatio = speechFrames / samples.length;
            const noiseRatio = noiseFrames / samples.length;

            try {
              source.disconnect();
            } catch (error) {
              // no-op
            }

            audioContext.close().catch(() => {});
            resolve({
              avgLevel,
              peakLevel,
              speechRatio,
              noiseRatio
            });
            return;
          }

          requestAnimationFrame(capture);
        };

        capture();
      });

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }

      if (analysis.peakLevel < 0.015 || analysis.speechRatio < 0.12) {
        setMicTestStatus({
          status: 'warning',
          type: 'warning',
          message: 'Your voice is barely reaching the mic. Try speaking closer to the microphone and retest.'
        });
        return;
      }

      if (analysis.noiseRatio > 0.45 || analysis.avgLevel > 0.09) {
        setMicTestStatus({
          status: 'warning',
          type: 'warning',
          message: 'Background noise seems high. Find a quieter spot or mute nearby devices before starting.'
        });
        return;
      }

      let heardText = '';
      const SpeechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechAPI) {
        heardText = await new Promise((resolve) => {
          const recognition = new SpeechAPI();
          let finalTranscript = '';
          let resolved = false;

          recognition.lang = 'en-US';
          recognition.interimResults = false;
          recognition.continuous = false;
          recognition.maxAlternatives = 1;

          recognition.onresult = (event) => {
            finalTranscript = event.results?.[0]?.[0]?.transcript || '';
            resolved = true;
            recognition.stop();
          };

          recognition.onerror = () => {
            if (!resolved) {
              resolved = true;
              recognition.stop();
            }
          };

          recognition.onend = () => {
            resolve(finalTranscript);
          };

          try {
            recognition.start();
            setTimeout(() => {
              if (!resolved) {
                recognition.stop();
              }
            }, 4000);
          } catch (error) {
            resolve('');
          }
        });
      }

      const normalize = (input) =>
        (input || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();

      const expectedWords = normalize(MIC_SAMPLE_PHRASE).split(' ').filter(Boolean);
      const heardNormalized = normalize(heardText);
      setMicTestHeardText(heardText);

      const missingKeywords = expectedWords.filter(
        (word) => word.length > 2 && !heardNormalized.includes(word)
      );

      if (!heardText || heardNormalized.length < 6 || missingKeywords.length > expectedWords.length / 2) {
        setMicTestStatus({
          status: 'warning',
          type: 'warning',
          message: heardText
            ? `I heard: “${heardText}”. Please speak clearly into the mic and try again.`
            : 'I couldn’t clearly understand your speech. Please speak closer to the microphone and retest.'
        });
        return;
      }

      setMicTestStatus({
        status: 'ready',
        type: 'success',
        message: `Mic check passed. I heard: “${heardText}”. When you hear the interviewer, respond clearly — for example: “${MIC_SAMPLE_PHRASE}.”`
      });
    } catch (error) {
      console.error('Mic readiness check failed:', error);
      setMicTestStatus({
        status: 'error',
        type: 'error',
        message: 'Unable to access the microphone. Please allow mic permissions and try again.'
      });
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    }
  }, [MIC_SAMPLE_PHRASE, micTestStatus.status]);

  useEffect(() => {
    if (!interviewStarted && interview && !micTestRunRef.current) {
      runMicReadinessCheck();
    }
  }, [interview, interviewStarted, runMicReadinessCheck]);

  // Stop all media streams
  const stopAllMedia = () => {
    stopAIAudioPlayback();

    // Stop local stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    // Stop screen share stream
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
    }

    // Clear video elements
    if (userVideoRef.current) {
      userVideoRef.current.srcObject = null;
    }
    if (screenShareRef.current) {
      screenShareRef.current.srcObject = null;
    }
  };

  const sendMessage = () => {
    if (!newMessage.trim() || !interviewStarted) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      message: newMessage,
      timestamp: new Date(),
      senderName: user?.name || 'You'
    };

    setChatMessages(prev => [...prev, userMessage]);
    const messageText = newMessage;
    setNewMessage('');

    // Send to AI and get streaming response
    sendMessageToAI(messageText);
  };

  // Send message to AI with streaming response
  const sendMessageToAI = async (messageText) => {
    try {
      setIsStreaming(true);
      setStreamingMessage('');

      // Prepare conversation history (last 10 messages for context)
      const conversationHistory = chatMessages.slice(-10).map(msg => ({
        sender: msg.sender,
        message: msg.message
      }));

      // Create AI message placeholder
      const aiMessageId = Date.now() + 1;
      const aiMessage = {
        id: aiMessageId,
        sender: 'ai',
        message: '',
        timestamp: new Date(),
        senderName: 'AI Interviewer',
        isStreaming: true
      };

      // Add placeholder to chat
      setChatMessages(prev => [...prev, aiMessage]);

      // Stream response from backend
      const response = await fetch(`${API_URL}/interviews/${interviewId}/ai-chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: messageText,
          conversationHistory
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.error) {
                throw new Error(data.error);
              }

              if (data.chunk) {
                accumulatedText += data.chunk;
                setStreamingMessage(accumulatedText);
                
                // Update the AI message in real-time
                setChatMessages(prev => prev.map(msg =>
                  msg.id === aiMessageId
                    ? { ...msg, message: accumulatedText, isStreaming: !data.done }
                    : msg
                ));
              }

              if (data.done) {
                setIsStreaming(false);
                setStreamingMessage('');
                
                if (accumulatedText) {
                  playAISpeech(accumulatedText);
                }
                break;
              }
            } catch (parseError) {
              console.error('Error parsing SSE data:', parseError);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error sending message to AI:', error);
      setIsStreaming(false);
      setStreamingMessage('');
      
      // Update AI message with error
      setChatMessages(prev => prev.map(msg =>
        msg.isStreaming && msg.id > Date.now() - 10000
          ? { ...msg, message: 'Sorry, I encountered an error. Please try again.', isStreaming: false }
          : msg
      ));
    }
  };

  const stopVoiceListening = useCallback(() => {
    if (voiceSilenceTimeoutRef.current) {
      clearTimeout(voiceSilenceTimeoutRef.current);
      voiceSilenceTimeoutRef.current = null;
    }
    voiceActivationRef.current = null;
    voiceCooldownRef.current = Date.now();
    SpeechRecognition.stopListening();
    voiceListeningStartRef.current = 0;
  }, []);

  const startVoiceListening = useCallback(() => {
    if (!browserSupportsSpeechRecognition) {
      setMediaError('Speech recognition is not supported in your browser.');
      return false;
    }

    try {
      resetTranscript();
      SpeechRecognition.startListening({
        continuous: true,
        language: 'en-US',
        interimResults: true,
      });
      setIsListening(true);
      setLastHeardPhrase('');
      voiceListeningStartRef.current = Date.now();
      return true;
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      setMediaError('Failed to start speech recognition. Please try again.');
      setIsListening(false);
      return false;
    }
  }, [browserSupportsSpeechRecognition, resetTranscript]);

  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      return;
    }

    if (!browserListening && isListening) {
      const finalText = (transcript || finalTranscript || '').trim();
      if (finalText && interviewStarted && isMeaningfulSpeech(finalText)) {
        const userMessage = {
          id: Date.now(),
          sender: 'user',
          message: finalText,
          timestamp: new Date(),
          senderName: user?.name || 'You',
        };

        setLastHeardPhrase(finalText);
        setChatMessages((prev) => [...prev, userMessage]);
        sendMessageToAI(finalText);
        setNewMessage('');
      }

      resetTranscript();
      setIsListening(false);
    }
  }, [
    browserListening,
    browserSupportsSpeechRecognition,
    interviewStarted,
    isListening,
    isMeaningfulSpeech,
    resetTranscript,
    sendMessageToAI,
    transcript,
    user,
  ]);

  // Automatic voice activation with noise suppression
  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      return;
    }

    if (!interviewStarted) {
      voiceActivationRef.current = null;
      if (voiceSilenceTimeoutRef.current) {
        clearTimeout(voiceSilenceTimeoutRef.current);
        voiceSilenceTimeoutRef.current = null;
      }
      return;
    }

    if (isAISpeaking || isStreaming) {
      if (isVoiceListening) {
        stopVoiceListening();
      }
      voiceActivationRef.current = null;
      if (voiceSilenceTimeoutRef.current) {
        clearTimeout(voiceSilenceTimeoutRef.current);
        voiceSilenceTimeoutRef.current = null;
      }
      return;
    }

    const now = Date.now();

    if (!isVoiceListening) {
      if (audioLevel >= VOICE_START_THRESHOLD) {
        if (!voiceActivationRef.current) {
          voiceActivationRef.current = now;
        } else if (
          now - voiceActivationRef.current >= VOICE_TRIGGER_HOLD_MS &&
          now - voiceCooldownRef.current >= VOICE_COOLDOWN_MS
        ) {
          const started = startVoiceListening();
          if (started) {
            voiceActivationRef.current = null;
            voiceCooldownRef.current = now;
          }
        }
      } else {
        voiceActivationRef.current = null;
      }
    } else {
      if (audioLevel <= VOICE_STOP_THRESHOLD) {
        if (!voiceSilenceTimeoutRef.current) {
          voiceSilenceTimeoutRef.current = setTimeout(() => {
            voiceSilenceTimeoutRef.current = null;
            voiceCooldownRef.current = Date.now();
            stopVoiceListening();
          }, VOICE_SILENCE_TIMEOUT_MS);
        }
      } else if (
        voiceListeningStartRef.current &&
        now - voiceListeningStartRef.current >= VOICE_MAX_LISTEN_DURATION_MS
      ) {
        voiceCooldownRef.current = now;
        stopVoiceListening();
      } else if (voiceSilenceTimeoutRef.current) {
        clearTimeout(voiceSilenceTimeoutRef.current);
        voiceSilenceTimeoutRef.current = null;
      }
    }
  }, [
    audioLevel,
    browserSupportsSpeechRecognition,
    interviewStarted,
    isAISpeaking,
    isStreaming,
    isVoiceListening,
    startVoiceListening,
    stopVoiceListening,
  ]);

  // Automatically pause listening when AI is responding or speaking
  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      return;
    }

    if ((isAISpeaking || isStreaming) && isVoiceListening) {
      stopVoiceListening();
    }
  }, [browserSupportsSpeechRecognition, isAISpeaking, isStreaming, isVoiceListening, stopVoiceListening]);

  // Speak text using Web Speech API (fallback if server audio fails)
  const speakText = useCallback((text) => {
    if (!('speechSynthesis' in window) || !text.trim()) return;

    // Cancel any ongoing speech
    if (synthRef.current && synthRef.current.speaking) {
      synthRef.current.cancel();
    }

    // Add natural pauses and speech patterns
    let processedText = text
      // Add pauses after periods and commas
      .replace(/\./g, '. ')
      .replace(/,/g, ', ')
      // Add slight pauses for question marks
      .replace(/\?/g, '? ')
      // Add natural breathing pauses
      .replace(/\b(well|so|um|you know|actually|basically)\b/gi, '$1, ')
      // Add emphasis to important words
      .replace(/\b(experience|skills|project|team|challenge|solution)\b/gi, '$1');

    const utterance = new SpeechSynthesisUtterance(processedText);
    utterance.lang = 'en-US';
    
    // More human-like speech settings
    utterance.rate = 1.05;        // Slightly faster to avoid sluggish delivery
    utterance.pitch = 1.1;        // Slightly higher pitch for friendliness
    utterance.volume = 0.9;       // Slightly lower volume for naturalness
    
    let voiceAssigned = false;
    if (selectedVoiceOption.startsWith('browser:') && availableVoices.length > 0) {
      const chosenVoice = availableVoices.find((voice) => voice.voiceURI === selectedVoiceUri);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        voiceAssigned = true;
      }
    }

    if (!voiceAssigned) {
      // Try to use a more natural voice if available
      const voices = synthRef.current.getVoices();
      let naturalVoice = voices.find(voice => 
        voice.name.includes('Google') || 
        voice.name.includes('Microsoft') || 
        voice.name.includes('Natural') ||
        voice.name.includes('Enhanced') ||
        voice.name.includes('Neural') ||
        voice.name.includes('Samantha') ||
        voice.name.includes('Alex') ||
        voice.name.includes('Victoria')
      );
      
      // If no enhanced voice found, try to find a female voice (usually more natural)
      if (!naturalVoice) {
        naturalVoice = voices.find(voice => 
          voice.name.includes('Female') || 
          voice.name.includes('Woman') ||
          voice.gender === 'female'
        );
      }
      
      if (naturalVoice) {
        utterance.voice = naturalVoice;
      }
    }

    utterance.onstart = () => {
      setIsAISpeaking(true);
    };

    utterance.onend = () => {
      setIsAISpeaking(false);
    };

    utterance.onerror = (error) => {
      console.error('Speech synthesis error:', error);
      setIsAISpeaking(false);
    };

    // Add a small delay to make it feel more natural
    setTimeout(() => {
      synthRef.current.speak(utterance);
    }, 200);
  }, [availableVoices, selectedVoiceOption, selectedVoiceUri]);

  const stopAIAudioPlayback = useCallback(() => {
    if (aiAudioRef.current) {
      aiAudioRef.current.pause();
      aiAudioRef.current = null;
    }
    setIsAISpeaking(false);
  }, []);

  const playAISpeech = useCallback(async (text, options = {}) => {
    const trimmedText = (text || '').trim();
    if (!trimmedText) {
      return;
    }

    if (!token || selectedVoiceOption.startsWith('browser:')) {
      speakText(trimmedText);
      return;
    }

    const { language = 'en', slow = false } = options;

    try {
      const response = await fetch(`${API_URL}/interviews/${interviewId}/ai-chat/tts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          text: trimmedText,
          language,
          slow
        })
      });

      if (!response.ok) {
        throw new Error(`TTS request failed with status ${response.status}`);
      }

      const data = await response.json();

      if (!data.success || !data.audioUrl) {
        throw new Error(data.message || 'Audio URL missing in TTS response');
      }

      if (typeof Audio === 'undefined') {
        speakText(trimmedText);
        return;
      }

      stopAIAudioPlayback();

      const audio = new Audio(data.audioUrl);
      aiAudioRef.current = audio;
      audio.playbackRate = 1.05;

      audio.onplay = () => {
        setIsAISpeaking(true);
      };

      audio.onended = () => {
        stopAIAudioPlayback();
      };

      audio.onerror = (error) => {
        console.error('AI audio playback error:', error);
        stopAIAudioPlayback();
        speakText(trimmedText);
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise.catch((err) => {
          throw err;
        });
      }
    } catch (error) {
      console.error('Error generating AI speech:', error);
      stopAIAudioPlayback();
      speakText(trimmedText);
    }
  }, [API_URL, interviewId, selectedVoiceOption, speakText, stopAIAudioPlayback, token]);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleVideo = async () => {
    const newVideoState = !isVideoEnabled;
    setIsVideoEnabled(newVideoState);

    if (interviewStarted && localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = newVideoState;
      } else if (newVideoState) {
        // If we're enabling video but no track exists, get new stream
        await startUserMedia();
      }
    }
  };

  const toggleAudio = async () => {
    const newAudioState = !isAudioEnabled;
    setIsAudioEnabled(newAudioState);

    if (interviewStarted && localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = newAudioState;
        // Restart audio monitoring if enabling
        if (newAudioState) {
          setupAudioLevelMonitoring(localStreamRef.current);
        } else {
          setAudioLevel(0);
          setIsSpeaking(false);
        }
      } else if (newAudioState) {
        // If we're enabling audio but no track exists, get new stream
        await startUserMedia();
      }
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        // Start screen sharing
        setMediaError('');
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            cursor: 'always',
            displaySurface: 'monitor'
          },
          audio: true
        });

        screenStreamRef.current = stream;

        // Show screen share in user video element (or separate element)
        if (userVideoRef.current) {
          userVideoRef.current.srcObject = stream;
          userVideoRef.current.play().catch(err => console.error('Error playing screen share:', err));
        }

        setIsScreenSharing(true);

        // Listen for when user stops sharing from browser UI
        stream.getVideoTracks()[0].addEventListener('ended', () => {
          stopScreenShare();
        });

        // Mute the video track of the camera (but keep audio from microphone if enabled)
        if (localStreamRef.current) {
          const videoTrack = localStreamRef.current.getVideoTracks()[0];
          if (videoTrack) {
            videoTrack.enabled = false;
          }
        }
      } else {
        // Stop screen sharing
        stopScreenShare();
      }
    } catch (error) {
      console.error('Error sharing screen:', error);
      if (error.name === 'NotAllowedError') {
        setMediaError('Screen sharing permission denied.');
      } else {
        setMediaError('Error sharing screen: ' + error.message);
      }
      setIsScreenSharing(false);
    }
  };

  const stopScreenShare = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
    }

    // Resume camera if video is enabled
    if (localStreamRef.current && userVideoRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack && isVideoEnabled) {
        videoTrack.enabled = true;
      }
      userVideoRef.current.srcObject = localStreamRef.current;
      userVideoRef.current.play().catch(err => console.error('Error playing video:', err));
    }

    setIsScreenSharing(false);
  };

  const leaveInterview = () => {
    if (window.confirm('Are you sure you want to leave the interview?')) {
      // Stop all media streams
      stopAllMedia();
      
      // Stop timer
      if (timerInterval) clearInterval(timerInterval);
      
      // Navigate away
      navigate('/interviews');
    }
  };

  const toggleChat = () => {
    setChatOpen(!chatOpen);
  };

  const handleVoiceOptionChange = (event) => {
    const value = event.target.value;
    setSelectedVoiceOption(value);
    setHasUserSelectedVoice(true);

    if (value.startsWith('browser:')) {
      const voiceUri = value.split(':')[1];
      setSelectedVoiceUri(voiceUri);
    } else {
      setSelectedVoiceUri(null);
    }

    stopAIAudioPlayback();
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white text-xl">Loading interview room...</div>
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white text-xl">Interview not found</div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-900 flex flex-col">
      {/* Header Bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-3 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/interviews')}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <div className="h-6 w-px bg-gray-600"></div>
          <div>
            <h2 className="text-white font-semibold">{interview.jobRole} Interview</h2>
            <p className="text-xs text-gray-400">Room ID: {interview.interviewRoomId}</p>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <label htmlFor="voice-choice" className="text-xs text-gray-400 uppercase tracking-wide">Voice</label>
            <select
              id="voice-choice"
              value={selectedVoiceOption}
              onChange={handleVoiceOptionChange}
              className="bg-gray-700 text-white text-sm rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="server">AI Studio Voice (Default)</option>
              {availableVoices.map((voice) => (
                <option key={voice.voiceURI} value={`browser:${voice.voiceURI}`}>
                  {voice.name} {voice.lang ? `(${voice.lang})` : ''}
                </option>
              ))}
            </select>
          </div>

          {interviewStarted && (
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-red-600 px-4 py-2 rounded-lg">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <span className="text-white font-medium">{formatTime(interviewTime)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {!interviewStarted ? (
          <div className="flex-1 flex items-center justify-center bg-black p-4">
            <PreInterviewScreen
              interview={interview}
              onStartInterview={startInterview}
              micTestStatus={micTestStatus}
              micHeardText={micTestHeardText}
              onRunMicTest={runMicReadinessCheck}
              samplePhrase={MIC_SAMPLE_PHRASE}
              isMicTesting={isMicTesting}
            />
          </div>
        ) : (
          <ActiveInterviewLayout
            interview={interview}
            user={user}
            mediaError={mediaError}
            onDismissMediaError={() => setMediaError('')}
            isScreenSharing={isScreenSharing}
            screenStreamRef={screenStreamRef}
            userVideoRef={userVideoRef}
            isVideoEnabled={isVideoEnabled}
            isAudioEnabled={isAudioEnabled}
            localStreamRef={localStreamRef}
            isSpeaking={isSpeaking}
            audioLevel={audioLevel}
            isAISpeaking={isAISpeaking}
            isStreaming={isStreaming}
            toggleAudio={toggleAudio}
            toggleVideo={toggleVideo}
            toggleScreenShare={toggleScreenShare}
            browserSupportsSpeechRecognition={browserSupportsSpeechRecognition}
            isVoiceListening={isVoiceListening}
            chatOpen={chatOpen}
            toggleChat={toggleChat}
            chatMessages={chatMessages}
            chatEndRef={chatEndRef}
            newMessage={newMessage}
            onNewMessageChange={setNewMessage}
            handleKeyPress={handleKeyPress}
            sendMessage={sendMessage}
            leaveInterview={leaveInterview}
          />
        )}
      </div>
    </div>
  );
};

export default InterviewRoom;

