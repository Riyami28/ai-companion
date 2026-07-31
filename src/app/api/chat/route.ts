import Groq from "groq-sdk";
import { RAJAT_SYSTEM_PROMPT, getEmotionAwarePrompt } from "@/lib/systemPrompts";

let groq: Groq | null = null;
function getGroqClient() {
  if (!groq) {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groq;
}

export async function POST(request: Request) {
  const { messages, emotion } = await request.json();

  const systemPrompt =
    RAJAT_SYSTEM_PROMPT +
    "\n\n" +
    getEmotionAwarePrompt(emotion || "neutral");

  const chatMessages = [
    { role: "system" as const, content: systemPrompt },
    ...messages.map((m: { role: string; content: string }) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  const stream = await getGroqClient().chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: chatMessages,
    temperature: 0.8,
    max_tokens: 1024,
    stream: true,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content || "";
        if (text) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
        }
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
