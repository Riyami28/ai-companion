"use client";

import { Message } from "@/stores/chatStore";

interface Props {
  message: Message;
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-xl px-3 py-2 text-[13px] leading-relaxed ${
          isUser
            ? "bg-violet-600/80 text-white"
            : "bg-white/[0.06] text-white/80"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}
