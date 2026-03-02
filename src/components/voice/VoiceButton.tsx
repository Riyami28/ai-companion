"use client";

import { useRef, useCallback, useEffect } from "react";
import { useChatStore } from "@/stores/chatStore";

interface Props {
  onResult: (transcript: string) => void;
}

interface SpeechRecognitionEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
    length: number;
  };
}

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function createRecognition(): SpeechRecognitionInstance | null {
  const SpeechRecognition =
    (window as unknown as Record<string, unknown>).SpeechRecognition ||
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  if (!SpeechRecognition) return null;
  return new (SpeechRecognition as new () => SpeechRecognitionInstance)();
}

export function VoiceButton({ onResult }: Props) {
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const { vcMode, setVcMode, setListening, isSpeaking, isLoading, isListening } = useChatStore();
  const shouldRestartRef = useRef(false);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      shouldRestartRef.current = false;
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }
    setListening(false);
  }, [setListening]);

  const startRecognition = useCallback(() => {
    // Don't start if AI is speaking or loading
    if (isSpeaking || isLoading) {
      shouldRestartRef.current = true;
      return;
    }

    // Stop existing
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
      recognitionRef.current = null;
    }

    const recognition = createRecognition();
    if (!recognition) {
      console.error("SpeechRecognition not supported in this browser");
      return;
    }

    recognition.continuous = true;
    recognition.interimResults = false;
    // en-IN works better for Hinglish in Chrome
    recognition.lang = "en-IN";

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      const lastResult = e.results[e.results.length - 1];
      if (lastResult.isFinal) {
        const transcript = lastResult[0].transcript.trim();
        if (transcript) {
          shouldRestartRef.current = true;
          // Stop listening while AI processes
          if (recognitionRef.current) {
            try { recognitionRef.current.abort(); } catch {}
            recognitionRef.current = null;
          }
          setListening(false);
          onResult(transcript);
        }
      }
    };

    recognition.onerror = (e) => {
      console.log("Speech recognition error:", e.error);
      if (e.error === "no-speech" || e.error === "aborted") {
        // Auto-restart on no-speech in VC mode
        if (vcMode && shouldRestartRef.current) {
          setTimeout(() => startRecognition(), 500);
          return;
        }
      }
      if (e.error === "not-allowed") {
        console.error("Microphone permission denied");
        setVcMode(false);
      }
      stopRecognition();
    };

    recognition.onend = () => {
      setListening(false);
      // Auto-restart in VC mode
      if (vcMode && shouldRestartRef.current && !isSpeaking && !isLoading) {
        setTimeout(() => startRecognition(), 300);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setListening(true);
    } catch (err) {
      console.error("Failed to start recognition:", err);
    }
  }, [isSpeaking, isLoading, vcMode, onResult, setListening, setVcMode, stopRecognition]);

  // Toggle VC mode
  const toggleVcMode = useCallback(() => {
    if (vcMode) {
      setVcMode(false);
      shouldRestartRef.current = false;
      stopRecognition();
    } else {
      setVcMode(true);
      shouldRestartRef.current = true;
      startRecognition();
    }
  }, [vcMode, setVcMode, startRecognition, stopRecognition]);

  // Auto-restart after AI finishes speaking
  useEffect(() => {
    if (vcMode && !isSpeaking && !isLoading && shouldRestartRef.current) {
      const timer = setTimeout(() => {
        startRecognition();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isSpeaking, isLoading, vcMode, startRecognition]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, []);

  return (
    <button
      type="button"
      onClick={toggleVcMode}
      className={`rounded-full w-11 h-11 flex items-center justify-center transition-all shrink-0 ${
        vcMode
          ? "bg-red-500 shadow-lg shadow-red-500/30"
          : "bg-white/10 hover:bg-white/20"
      }`}
      title={vcMode ? "Stop listening" : "Start voice mode"}
    >
      {vcMode ? (
        <div className="relative">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-white">
            <path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" />
            <path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z" />
          </svg>
          {isListening && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-white rounded-full animate-pulse" />
          )}
        </div>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-white">
          <path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" />
          <path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z" />
        </svg>
      )}
    </button>
  );
}
