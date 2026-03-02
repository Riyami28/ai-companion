"use client";

import dynamic from "next/dynamic";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { ChatInput } from "@/components/chat/ChatInput";
import { useChatStore } from "@/stores/chatStore";

const RPMAvatar = dynamic(
  () => import("@/components/avatar/RPMAvatar"),
  { ssr: false, loading: () => <div className="w-full h-full bg-[#0a0a1a]" /> }
);

export default function Home() {
  const { isSpeaking, isListening, vcMode, avatarReady } = useChatStore();
  const messages = useChatStore((s) => s.messages);

  return (
    <div className="h-screen w-screen bg-[#0a0a1a] overflow-hidden relative">
      {/* Full-screen avatar - Allen style */}
      <div className="absolute inset-0">
        <RPMAvatar />
      </div>

      {/* Ambient glow when speaking */}
      {isSpeaking && (
        <div className="absolute inset-0 pointer-events-none z-[1]">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[500px] h-[400px] rounded-full bg-violet-500/8 blur-[100px]" />
        </div>
      )}

      {/* Top status bar - minimal like Allen's UI */}
      <div className={`absolute top-0 left-0 right-0 flex items-center justify-between px-5 py-3 z-10 transition-opacity duration-500 ${avatarReady ? "opacity-100" : "opacity-0"}`}>
        <div className="flex items-center gap-2.5">
          <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
            isSpeaking
              ? "bg-green-400 shadow-lg shadow-green-400/40 animate-pulse"
              : isListening
              ? "bg-red-400 shadow-lg shadow-red-400/40 animate-pulse"
              : "bg-white/20"
          }`} />
          <span className="text-white/50 text-xs font-medium tracking-wide">Rajat</span>
          {isSpeaking && (
            <span className="text-green-400/40 text-[10px] animate-pulse">Speaking</span>
          )}
          {isListening && !isSpeaking && (
            <span className="text-red-400/40 text-[10px] animate-pulse">Listening</span>
          )}
        </div>
        {vcMode && (
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
            <span className="text-red-400/40 text-[10px]">VC</span>
          </div>
        )}
      </div>

      {/* Bottom overlay - chat + input, only when avatar is loaded */}
      <div className={`absolute bottom-0 left-0 right-0 z-10 transition-opacity duration-500 ${avatarReady ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
        {/* Gradient fade from transparent to dark */}
        <div className="h-20 bg-gradient-to-t from-[#0a0a1a]/90 to-transparent pointer-events-none" />

        <div className="bg-[#0a0a1a]/80 backdrop-blur-md pb-5 px-4">
          <div className="w-full max-w-lg mx-auto space-y-2">
            {/* Chat messages - compact, scrollable */}
            {messages.length > 0 && (
              <div className="max-h-[160px] overflow-y-auto rounded-2xl bg-white/[0.03] border border-white/[0.04]">
                <ChatPanel />
              </div>
            )}

            {/* Hint text when empty */}
            {messages.length === 0 && (
              <p className="text-center text-white/15 text-[11px] pb-1">
                Say something or tap the mic to start talking...
              </p>
            )}

            {/* Input bar */}
            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06]">
              <ChatInput />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
