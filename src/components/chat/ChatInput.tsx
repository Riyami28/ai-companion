"use client";

import { useState, useRef, useCallback } from "react";
import { useChatStore } from "@/stores/chatStore";
import { useAvatarStore } from "@/stores/avatarStore";
import { useEmotionStore } from "@/stores/emotionStore";
import { EMOTION_EXPRESSIONS } from "@/lib/emotionMap";
import { VoiceButton } from "../voice/VoiceButton";

export function ChatInput() {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mouthIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { addMessage, updateLastAssistant, setLoading, setSpeaking } = useChatStore();
  const { setTargetExpression, setTalking, setMouthOpenness } = useAvatarStore();
  const { detectedEmotion } = useEmotionStore();
  const messages = useChatStore((s) => s.messages);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (mouthIntervalRef.current) {
      clearInterval(mouthIntervalRef.current);
      mouthIntervalRef.current = null;
    }
    setSpeaking(false);
    setTalking(false);
    setMouthOpenness(0);
  }, [setSpeaking, setTalking, setMouthOpenness]);

  const speakText = useCallback(async (text: string) => {
    stopSpeaking();

    try {
      // Use Edge TTS API for human-like male voice
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (!res.ok) {
        // Fallback to Web Speech API if Edge TTS fails
        if ("speechSynthesis" in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 1.15;
          utterance.pitch = 0.75;
          const voices = window.speechSynthesis.getVoices();
          const maleVoice = voices.find(v =>
            v.name.includes("Google UK English Male") ||
            v.name.includes("Daniel") ||
            v.name.includes("Aaron") ||
            (v.lang.startsWith("en") && v.name.toLowerCase().includes("male"))
          ) || voices.find(v => v.lang.startsWith("en"));
          if (maleVoice) utterance.voice = maleVoice;

          utterance.onstart = () => { setSpeaking(true); setTalking(true); };
          utterance.onend = stopSpeaking;
          utterance.onerror = stopSpeaking;

          let interval: ReturnType<typeof setInterval>;
          utterance.onstart = () => {
            setSpeaking(true);
            setTalking(true);
            interval = setInterval(() => setMouthOpenness(Math.random() * 0.8 + 0.2), 100);
            mouthIntervalRef.current = interval;
          };
          utterance.onend = () => { clearInterval(interval); stopSpeaking(); };
          utterance.onerror = () => { clearInterval(interval); stopSpeaking(); };

          window.speechSynthesis.speak(utterance);
        }
        return;
      }

      const audioBlob = await res.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      // Analyze audio for mouth animation
      const audioContext = new AudioContext();
      const source = audioContext.createMediaElementSource(audio);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      audio.onplay = () => {
        setSpeaking(true);
        setTalking(true);

        // Animate mouth based on actual audio volume
        mouthIntervalRef.current = setInterval(() => {
          analyser.getByteFrequencyData(dataArray);
          // Get average volume from vocal frequency range (85-300Hz)
          let sum = 0;
          const start = Math.floor(85 / (audioContext.sampleRate / analyser.fftSize));
          const end = Math.floor(400 / (audioContext.sampleRate / analyser.fftSize));
          for (let i = start; i < end && i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / (end - start);
          const normalized = Math.min(1, avg / 128);
          setMouthOpenness(normalized);
        }, 50);
      };

      audio.onended = () => {
        stopSpeaking();
        URL.revokeObjectURL(audioUrl);
        audioContext.close();
      };

      audio.onerror = () => {
        stopSpeaking();
        URL.revokeObjectURL(audioUrl);
      };

      await audio.play();
    } catch (error) {
      console.error("TTS error:", error);
      stopSpeaking();
    }
  }, [stopSpeaking, setSpeaking, setTalking, setMouthOpenness]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      // Stop any current speech
      stopSpeaking();

      addMessage("user", text.trim());
      setInput("");
      setLoading(true);
      setTargetExpression(EMOTION_EXPRESSIONS.neutral);

      const chatMessages = [
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: text.trim() },
      ];

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: chatMessages,
            emotion: detectedEmotion,
          }),
        });

        if (!res.ok) throw new Error("Chat API failed");

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No reader");

        addMessage("assistant", "");
        let fullText = "";

        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ") && line !== "data: [DONE]") {
              try {
                const data = JSON.parse(line.slice(6));
                fullText += data.text;
                updateLastAssistant(fullText);
              } catch {
                // skip parse errors
              }
            }
          }
        }

        setLoading(false);

        setTargetExpression(EMOTION_EXPRESSIONS.happy);
        setTimeout(() => setTargetExpression(EMOTION_EXPRESSIONS.neutral), 3000);

        // Speak with human-like voice
        if (fullText) {
          speakText(fullText);
        }
      } catch (error) {
        console.error("Chat error:", error);
        setLoading(false);
        addMessage("assistant", "Sorry, something went wrong. Check if Groq API key is set!");
      }
    },
    [messages, detectedEmotion, addMessage, updateLastAssistant, setLoading, setTargetExpression, speakText, stopSpeaking]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <form onSubmit={handleSubmit} className="p-3 border-t border-white/[0.06]">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Talk to Rajat..."
          className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30 transition-all"
        />
        <VoiceButton onResult={(transcript) => sendMessage(transcript)} />
        <button
          type="submit"
          disabled={!input.trim()}
          className="bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-full w-10 h-10 flex items-center justify-center transition-colors shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
          </svg>
        </button>
      </div>
    </form>
  );
}
