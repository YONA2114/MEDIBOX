import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  X,
  Volume2,
  Radio,
  Sparkles,
  AlertCircle,
  Square,
} from 'lucide-react';

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({ isOpen, onClose }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [statusText, setStatusText] = useState('Connecting to Live API...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioQueueRef = useRef<AudioBufferSourceNode[]>([]);

  useEffect(() => {
    if (isOpen) {
      startLiveSession();
    } else {
      stopLiveSession();
    }
    return () => {
      stopLiveSession();
    };
  }, [isOpen]);

  const startLiveSession = async () => {
    setErrorMsg(null);
    setStatusText('Connecting to gemini-3.8-live...');

    try {
      // Connect WebSocket to /live
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/live`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      // Audio contexts: input 16kHz, output 24kHz
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const inputCtx = new AudioCtxClass({ sampleRate: 16000 });
      const outputCtx = new AudioCtxClass({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      ws.onopen = async () => {
        setIsConnected(true);
        setStatusText('Live connected. Requesting microphone...');

        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              channelCount: 1,
              sampleRate: 16000,
              echoCancellation: true,
              noiseSuppression: true,
            },
          });
          streamRef.current = stream;

          const source = inputCtx.createMediaStreamSource(stream);
          // Script processor to capture 16kHz PCM chunks
          const processor = inputCtx.createScriptProcessor(2048, 1, 1);
          processorRef.current = processor;

          processor.onaudioprocess = (e) => {
            if (ws.readyState !== WebSocket.OPEN) return;
            const inputData = e.inputBuffer.getChannelData(0);
            
            // Convert Float32Array to 16-bit PCM ArrayBuffer
            const pcm16 = new Int16Array(inputData.length);
            for (let i = 0; i < inputData.length; i++) {
              const s = Math.max(-1, Math.min(1, inputData[i]));
              pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
            }

            // Convert to base64
            let binary = '';
            const bytes = new Uint8Array(pcm16.buffer);
            for (let i = 0; i < bytes.byteLength; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            const base64Audio = btoa(binary);

            ws.send(JSON.stringify({ audio: base64Audio }));
          };

          source.connect(processor);
          processor.connect(inputCtx.destination);

          setIsRecording(true);
          setStatusText('Listening... Speak naturally with MediBox AI');
        } catch (micErr: any) {
          console.error('Microphone error:', micErr);
          setErrorMsg('Microphone access denied or unavailable.');
          setStatusText('Microphone required');
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.interrupted) {
            // Stop any currently playing audio nodes
            audioQueueRef.current.forEach((node) => {
              try {
                node.stop();
              } catch (_) {}
            });
            audioQueueRef.current = [];
            if (outputAudioCtxRef.current) {
              nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
            }
            setIsAiSpeaking(false);
          }

          if (msg.audio && outputAudioCtxRef.current) {
            setIsAiSpeaking(true);
            playPcmChunk(outputAudioCtxRef.current, msg.audio);
          }

          if (msg.error) {
            setErrorMsg(msg.error);
          }
        } catch (err) {
          console.error('Error handling WebSocket message:', err);
        }
      };

      ws.onerror = (e) => {
        console.error('Live API WebSocket error:', e);
        setErrorMsg('Connection error to Gemini Live API.');
        setStatusText('Connection error');
      };

      ws.onclose = () => {
        setIsConnected(false);
        setIsRecording(false);
        setIsAiSpeaking(false);
      };
    } catch (err: any) {
      console.error('Failed to start Live session:', err);
      setErrorMsg(err?.message || 'Failed to start Live session.');
    }
  };

  const playPcmChunk = (ctx: AudioContext, base64Audio: string) => {
    try {
      const binary = atob(base64Audio);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const pcm16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(pcm16.length);
      for (let i = 0; i < pcm16.length; i++) {
        float32[i] = pcm16[i] / 32768.0;
      }

      const buffer = ctx.createBuffer(1, float32.length, 24000);
      buffer.copyToChannel(float32, 0);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const currentTime = ctx.currentTime;
      if (nextStartTimeRef.current < currentTime) {
        nextStartTimeRef.current = currentTime;
      }

      source.start(nextStartTimeRef.current);
      nextStartTimeRef.current += buffer.duration;
      audioQueueRef.current.push(source);

      source.onended = () => {
        audioQueueRef.current = audioQueueRef.current.filter((n) => n !== source);
        if (audioQueueRef.current.length === 0) {
          setIsAiSpeaking(false);
        }
      };
    } catch (e) {
      console.warn('PCM playback error:', e);
    }
  };

  const stopLiveSession = () => {
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch (_) {}
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      try {
        inputAudioCtxRef.current.close();
      } catch (_) {}
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      try {
        outputAudioCtxRef.current.close();
      } catch (_) {}
      outputAudioCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch (_) {}
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsRecording(false);
    setIsAiSpeaking(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-[calc(100%-24px)] sm:w-full max-w-md bg-[#0d1424] border border-cyan-500/30 rounded-2xl shadow-2xl p-6 text-slate-100 relative space-y-5 text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
          aria-label="Close conversation"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="space-y-1 pt-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[11px] font-mono font-medium">
            <Radio className="w-3 h-3 animate-pulse" />
            <span>gemini-3.8-live</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Real-Time Voice Assistant</h2>
          <p className="text-xs text-slate-400">
            Talk hands-free about medications, schedules, and pill refills.
          </p>
        </div>

        {/* Central Audio Wave Orb */}
        <div className="py-6 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            {/* Outer animated rings */}
            {isAiSpeaking && (
              <span className="absolute w-28 h-28 rounded-full bg-teal-500/20 animate-ping" />
            )}
            {isRecording && (
              <span className="absolute w-24 h-24 rounded-full bg-cyan-500/20 animate-pulse" />
            )}

            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all ${
                isAiSpeaking
                  ? 'bg-gradient-to-tr from-teal-500 to-emerald-400 text-slate-950 scale-110 shadow-teal-500/40'
                  : isRecording
                  ? 'bg-gradient-to-tr from-cyan-500 to-blue-500 text-slate-950 shadow-cyan-500/30'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {isAiSpeaking ? (
                <Volume2 className="w-8 h-8 animate-bounce" />
              ) : isRecording ? (
                <Mic className="w-8 h-8" />
              ) : (
                <MicOff className="w-8 h-8" />
              )}
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <p className="text-xs font-semibold text-white">
              {isAiSpeaking ? 'MediBox AI is speaking...' : isRecording ? 'Listening to you...' : 'Connecting...'}
            </p>
            <p className="text-[11px] text-slate-400">{statusText}</p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center justify-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Controls */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-center gap-3">
          <button
            onClick={onClose}
            className="touch-target px-5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-colors flex items-center gap-1.5"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>End Call</span>
          </button>
        </div>
      </div>
    </div>
  );
};
