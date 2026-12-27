import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  ImagePlus,
  Volume2,
  VolumeX,
  Trash2,
  Square,
  X,
  Radio,
  MessageSquare,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  askJarvisChat,
  synthesizeJarvisSpeech,
  transcribeAudioClip,
} from '../lib/api';
import {
  fileToBase64,
  float32ToPcm16Base64,
  Pcm24kPlayer,
} from '../lib/audio';

const QUICK_PROMPTS = [
  'What is my workout today?',
  'How much protein do I need?',
  'Analyze my recovery.',
  'Create my diet for tomorrow.',
  'How much water should I drink?',
  'Am I ready for another workout?',
];

const TOPICS = ['general', 'workout', 'nutrition', 'recovery', 'martial_arts', 'skincare'];

export function JarvisPage() {
  const {
    jarvisChats,
    appendJarvisMessage,
    clearJarvisHistory,
    buildJarvisContext,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<'chat' | 'voice'>('chat');
  const [topic, setTopic] = useState('general');
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);

  // Dictation (single-turn STT via Gemini transcribe)
  const [isDictating, setIsDictating] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const dictationChunksRef = useRef<Blob[]>([]);

  // TTS playback
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [ttsMuted, setTtsMuted] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Live Voice (WebSocket -> gemini-4-live)
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playerRef = useRef<Pcm24kPlayer | null>(null);
  const mutedRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [jarvisChats.length, liveTranscript.length, mode]);

  useEffect(() => {
    mutedRef.current = ttsMuted;
    playerRef.current?.setMuted(ttsMuted);
    if (ttsMuted && audioElRef.current) {
      audioElRef.current.pause();
      setSpeakingMsgId(null);
    }
  }, [ttsMuted]);

  const stopLiveVoice = () => {
    try {
      processorRef.current?.disconnect();
      processorRef.current = null;
    } catch {
      // ignore
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (inputCtxRef.current && inputCtxRef.current.state !== 'closed') {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    playerRef.current?.stopAll();
    setLiveStatus('idle');
  };

  useEffect(() => {
    return () => {
      stopLiveVoice();
      playerRef.current?.close();
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
    };
  }, []);

  const handleAttachFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please attach a valid image file (food or progress photo).');
      return;
    }
    try {
      const { base64, mimeType } = await fileToBase64(file);
      const previewUrl = URL.createObjectURL(file);
      setAttachedImage({ base64, mimeType, previewUrl, name: file.name });
    } catch {
      showToast('Could not read the selected image.');
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text && !attachedImage) return;
    setError(null);
    setSending(true);
    const promptToSend = text || 'Please analyze this image carefully.';
    const imgPayload = attachedImage;
    setInputText('');
    setAttachedImage(null);

    try {
      await appendJarvisMessage({
        role: 'user',
        text: imgPayload ? `[Photo attached: ${imgPayload.name}] ${promptToSend}` : promptToSend,
        topic,
        hasImage: Boolean(imgPayload),
      });

      const reply = await askJarvisChat({
        message: promptToSend,
        history: jarvisChats.slice(-10).map((m) => ({ role: m.role, text: m.text })),
        userContext: buildJarvisContext(),
        imageBase64: imgPayload?.base64,
        imageMimeType: imgPayload?.mimeType,
        topic,
      });

      await appendJarvisMessage({
        role: 'assistant',
        text: reply,
        topic,
        hasImage: false,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'JARVIS could not reply.');
    } finally {
      setSending(false);
    }
  };

  const handleSpeakMessage = async (msgId: string, text: string) => {
    if (ttsMuted) {
      showToast('Unmute audio first to play speech.');
      return;
    }
    if (speakingMsgId === msgId) {
      audioElRef.current?.pause();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msgId);
    try {
      const { audioBase64, mimeType } = await synthesizeJarvisSpeech(text);
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioElRef.current = audio;
      audio.onended = () => setSpeakingMsgId(null);
      audio.onerror = () => setSpeakingMsgId(null);
      await audio.play();
    } catch (err) {
      setSpeakingMsgId(null);
      showToast(err instanceof Error ? err.message : 'Speech playback failed.');
    }
  };

  const toggleDictation = async () => {
    if (isDictating) {
      mediaRecorderRef.current?.stop();
      setIsDictating(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      dictationChunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) dictationChunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(dictationChunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          try {
            showToast('Transcribing audio...');
            const transcript = await transcribeAudioClip(base64, blob.type || 'audio/webm');
            if (transcript) {
              setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
            }
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Transcription failed.');
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setIsDictating(true);
    } catch {
      showToast('Microphone permission denied or unavailable.');
    }
  };

  const startLiveVoice = async () => {
    setLiveError(null);
    setLiveStatus('connecting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/api/jarvis/live`);
      wsRef.current = ws;

      if (!playerRef.current) {
        playerRef.current = new Pcm24kPlayer();
      }
      playerRef.current.setMuted(mutedRef.current);

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data) as {
          type: string;
          data?: string;
          text?: string;
          error?: string;
        };
        if (msg.type === 'ready') {
          setLiveStatus('listening');
          const ctx = buildJarvisContext();
          if (ctx) {
            ws.send(JSON.stringify({ type: 'context', context: ctx }));
          }
          const inputCtx = new AudioContext({ sampleRate: 16000 });
          inputCtxRef.current = inputCtx;
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;
          source.connect(processor);
          processor.connect(inputCtx.destination);
          processor.onaudioprocess = (e) => {
            if (ws.readyState === WebSocket.OPEN) {
              const base64 = float32ToPcm16Base64(e.inputBuffer.getChannelData(0));
              ws.send(JSON.stringify({ type: 'audio', audio: base64 }));
            }
          };
        } else if (msg.type === 'audio' && msg.data) {
          setLiveStatus('speaking');
          playerRef.current?.playBase64Pcm(msg.data);
        } else if (msg.type === 'interrupted') {
          playerRef.current?.stopAll();
          setLiveStatus('listening');
        } else if (msg.type === 'turnComplete') {
          setLiveStatus('listening');
        } else if (msg.type === 'inputTranscript' && msg.text) {
          const text = msg.text;
          setLiveTranscript((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === 'user') {
              return [...prev.slice(0, -1), { role: 'user', text: `${last.text} ${text}` }];
            }
            return [...prev, { role: 'user', text }];
          });
        } else if (msg.type === 'outputTranscript' && msg.text) {
          const text = msg.text;
          setLiveTranscript((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === 'assistant') {
              return [...prev.slice(0, -1), { role: 'assistant', text: `${last.text}${text}` }];
            }
            return [...prev, { role: 'assistant', text }];
          });
        } else if (msg.type === 'error') {
          setLiveError(msg.error || 'Voice stream error.');
          stopLiveVoice();
        } else if (msg.type === 'closed') {
          stopLiveVoice();
        }
      };

      ws.onerror = () => {
        setLiveError('WebSocket connection to live voice service failed.');
        stopLiveVoice();
      };
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Microphone access is required for Live Voice.');
      stopLiveVoice();
    }
  };

  const interruptLiveVoice = () => {
    playerRef.current?.stopAll();
    setLiveStatus('listening');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">JARVIS AI</h1>
          <p className="text-sm text-zinc-400">
            Personal body assistant for training, nutrition, recovery, martial arts, and skincare
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-black/50 border border-emerald-500/20">
            <button
              onClick={() => {
                stopLiveVoice();
                setMode('chat');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                mode === 'chat' ? 'bg-emerald-500 text-black' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Text Mode
            </button>
            <button
              onClick={() => setMode('voice')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                mode === 'voice' ? 'bg-emerald-500 text-black' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Live Voice
            </button>
          </div>

          <button
            onClick={() => setTtsMuted((m) => !m)}
            aria-label={ttsMuted ? 'Unmute voice' : 'Mute voice'}
            className="p-2.5 rounded-xl border border-emerald-500/20 bg-black/40 text-zinc-300 hover:text-white hover:border-emerald-500/40 cursor-pointer"
          >
            {ttsMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => {
              if (mode === 'voice' && wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: 'text', text: q }));
                setLiveTranscript((prev) => [...prev, { role: 'user', text: q }]);
              } else {
                setMode('chat');
                void handleSend(q);
              }
            }}
            className="px-3.5 py-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] text-xs text-emerald-100 hover:bg-emerald-500/15 hover:border-emerald-400/40 transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {mode === 'voice' ? (
        <div className="glass-panel rounded-2xl p-6 sm:p-10 flex flex-col items-center gap-6">
          <div className="text-center space-y-1">
            <h2 className="font-display text-2xl font-semibold text-white">
              {liveStatus === 'idle' && 'Start a Real-Time Voice Session'}
              {liveStatus === 'connecting' && 'Connecting to JARVIS Voice...'}
              {liveStatus === 'listening' && 'Listening — Speak naturally'}
              {liveStatus === 'speaking' && 'JARVIS is speaking'}
            </h2>
            <p className="text-xs text-zinc-400">
              Ask about today’s workout, protein targets, steps, recovery, or tomorrow’s diet.
            </p>
          </div>

          {/* Animated Waveform */}
          <div className="h-24 flex items-center justify-center gap-1.5 w-full max-w-md">
            {Array.from({ length: 24 }).map((_, i) => (
              <div
                key={i}
                className={`w-1.5 rounded-full transition-all duration-150 ${
                  liveStatus === 'listening' || liveStatus === 'speaking'
                    ? 'bg-emerald-400 voice-bar'
                    : 'bg-emerald-500/25 h-3'
                }`}
                style={{
                  height:
                    liveStatus === 'speaking'
                      ? `${28 + ((i * 19) % 58)}px`
                      : liveStatus === 'listening'
                      ? `${18 + ((i * 13) % 40)}px`
                      : '12px',
                  animationDelay: `${(i % 8) * 90}ms`,
                }}
              />
            ))}
          </div>

          {liveError && (
            <div className="max-w-lg w-full rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200 text-center">
              {liveError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            {liveStatus === 'idle' ? (
              <button
                onClick={startLiveVoice}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-emerald-500 text-black font-semibold text-sm hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                Start Voice Conversation
              </button>
            ) : (
              <>
                <button
                  onClick={interruptLiveVoice}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-100 text-sm font-medium hover:bg-emerald-500/20 cursor-pointer"
                >
                  Interrupt Speech
                </button>
                <button
                  onClick={stopLiveVoice}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-sm font-semibold hover:bg-red-500/30 cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  Stop Session
                </button>
              </>
            )}
          </div>

          {/* Live Transcript */}
          <div className="w-full max-w-2xl rounded-xl bg-black/40 border border-emerald-500/15 p-4 max-h-72 overflow-y-auto space-y-3">
            <p className="text-xs font-medium text-zinc-400">Live Conversation Transcript</p>
            {liveTranscript.length === 0 ? (
              <p className="text-xs text-zinc-500">Your spoken words and JARVIS replies will appear here in real time.</p>
            ) : (
              liveTranscript.map((line, idx) => (
                <div key={idx} className={`text-sm ${line.role === 'user' ? 'text-emerald-200' : 'text-zinc-200'}`}>
                  <span className="text-xs font-mono text-zinc-500 mr-2">
                    {line.role === 'user' ? 'You:' : 'JARVIS:'}
                  </span>
                  {line.text}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl overflow-hidden flex flex-col h-[640px]">
          {/* Topic bar */}
          <div className="px-5 py-3 border-b border-emerald-500/15 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {TOPICS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTopic(t)}
                  className={`px-3 py-1 rounded-lg text-xs capitalize cursor-pointer transition-colors ${
                    topic === t
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/35'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
            {jarvisChats.length > 0 && (
              <button
                onClick={() => void clearJarvisHistory()}
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-red-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear History
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {jarvisChats.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2">
                <h3 className="font-display text-xl font-semibold text-white">Ready to assist</h3>
                <p className="text-sm text-zinc-400">
                  Ask anything about muscle building, fat loss, Indian meals, workouts, martial arts, sleep, recovery, or skincare. Attach a food or progress photo for multimodal analysis.
                </p>
              </div>
            )}

            {jarvisChats.map((msg) => {
              const id = msg.id || `${msg.role}_${msg.text.slice(0, 12)}`;
              return (
                <div
                  key={id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                      msg.role === 'user'
                        ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-50'
                        : 'bg-black/45 border border-emerald-500/12 text-zinc-200'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    {msg.role === 'assistant' && (
                      <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px] text-zinc-500">
                        <span className="capitalize">{msg.topic.replace('_', ' ')}</span>
                        <button
                          onClick={() => void handleSpeakMessage(id, msg.text)}
                          className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {speakingMsgId === id ? 'Stop' : 'Speak'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-black/45 border border-emerald-500/12 text-xs text-emerald-300">
                  JARVIS is thinking...
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                {error}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Attached Image Preview */}
          {attachedImage && (
            <div className="px-5 py-2 border-t border-emerald-500/10 flex items-center gap-3 bg-black/30">
              <img
                src={attachedImage.previewUrl}
                alt="Attachment preview"
                className="w-12 h-12 rounded-lg object-cover border border-emerald-500/30"
              />
              <span className="text-xs text-zinc-300 truncate flex-1">{attachedImage.name}</span>
              <button
                onClick={() => setAttachedImage(null)}
                className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Remove attachment"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-4 border-t border-emerald-500/15 flex items-center gap-2 bg-black/30"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleAttachFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-3 rounded-xl border border-emerald-500/20 text-zinc-300 hover:text-emerald-300 hover:border-emerald-500/40 cursor-pointer shrink-0"
              aria-label="Attach food or progress photo"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void toggleDictation()}
              className={`p-3 rounded-xl border cursor-pointer shrink-0 transition-colors ${
                isDictating
                  ? 'border-red-400 bg-red-500/20 text-red-200'
                  : 'border-emerald-500/20 text-zinc-300 hover:text-emerald-300 hover:border-emerald-500/40'
              }`}
              aria-label={isDictating ? 'Stop recording' : 'Voice dictate message'}
            >
              {isDictating ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask JARVIS about training, Indian food, recovery, or upload a photo..."
              className="flex-1 min-w-0 bg-black/50 border border-emerald-500/20 rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={sending || (!inputText.trim() && !attachedImage)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 text-black font-semibold text-sm hover:bg-emerald-400 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
