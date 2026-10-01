import React, { useState, useRef } from 'react';
import {
  Mic,
  Square,
  X,
  Sparkles,
  Loader2,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';

interface AudioTranscribeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyTranscript?: (text: string) => void;
}

export const AudioTranscribeModal: React.FC<AudioTranscribeModalProps> = ({
  isOpen,
  onClose,
  onApplyTranscript,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  if (!isOpen) return null;

  const startRecording = async () => {
    setError(null);
    setTranscript(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await uploadAndTranscribe(audioBlob);
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Error starting recording:', err);
      setError('Could not access microphone.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const uploadAndTranscribe = async (blob: Blob) => {
    setIsTranscribing(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        const res = await fetch('/api/ai/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: base64Data,
            mimeType: 'audio/webm',
          }),
        });

        const data = await res.json();
        if (data.success) {
          setTranscript(data.transcript);
        } else {
          setError(data.error || 'Transcription failed.');
        }
        setIsTranscribing(false);
      };
    } catch (err: any) {
      console.error('Transcription error:', err);
      setError(err?.message || 'Failed to process audio.');
      setIsTranscribing(false);
    }
  };

  const handleCopy = () => {
    if (transcript) {
      navigator.clipboard.writeText(transcript);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-[calc(100%-24px)] sm:w-full max-w-lg bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-5 sm:p-6 relative text-slate-100 space-y-4">
        <button
          onClick={onClose}
          className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-300 font-bold">
            <Mic className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">Voice Dictation & Transcription</h2>
              <span className="text-[10px] font-mono text-teal-300 bg-teal-950 px-2 py-0.5 rounded border border-teal-800/80">
                gemini-3.5-transcribe
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Speak into your microphone to transcribe clinical notes or prescription instructions.
            </p>
          </div>
        </div>

        {/* Record Control Area */}
        <div className="p-6 bg-slate-900/50 rounded-2xl border border-slate-800 text-center space-y-3">
          <div className="flex items-center justify-center">
            {isRecording ? (
              <button
                onClick={stopRecording}
                className="w-16 h-16 rounded-full bg-rose-500 hover:bg-rose-400 text-white flex items-center justify-center shadow-lg shadow-rose-500/30 transition-all animate-pulse"
                title="Stop recording"
              >
                <Square className="w-6 h-6 fill-current" />
              </button>
            ) : (
              <button
                onClick={startRecording}
                disabled={isTranscribing}
                className="w-16 h-16 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center shadow-lg shadow-cyan-500/25 transition-all"
                title="Start recording"
              >
                <Mic className="w-7 h-7" />
              </button>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-white">
              {isRecording
                ? `Recording audio... (${recordingSeconds}s)`
                : isTranscribing
                ? 'Transcribing audio with gemini-3.5-transcribe...'
                : 'Click microphone to begin dictating'}
            </p>
            <p className="text-[11px] text-slate-400">
              {isRecording ? 'Click the red stop button when finished speaking' : 'Audio is processed securely'}
            </p>
          </div>

          {isTranscribing && (
            <div className="flex items-center justify-center gap-2 text-xs text-cyan-400 pt-1">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating medical transcript...</span>
            </div>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Transcript Result */}
        {transcript && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Generated Transcript:</span>
              <button
                onClick={handleCopy}
                className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
            </div>
            <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-xs text-slate-200 leading-relaxed max-h-36 overflow-y-auto">
              {transcript}
            </div>

            {onApplyTranscript && (
              <button
                onClick={() => {
                  onApplyTranscript(transcript);
                  onClose();
                }}
                className="w-full py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs rounded-xl transition-colors"
              >
                Apply to Notes
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
