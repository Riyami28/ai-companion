import { EdgeTTS } from "node-edge-tts";
import { writeFile, readFile, unlink } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  const { text } = await request.json();

  if (!text) {
    return new Response("No text provided", { status: 400 });
  }

  const tmpFile = join(tmpdir(), `astra-tts-${randomUUID()}.mp3`);

  try {
    // Deep masculine English voice — fast and natural
    const tts = new EdgeTTS({
      voice: "en-US-GuyNeural",
      lang: "en-US",
      rate: "+20%",
      pitch: "-10Hz",
      volume: "+0%",
      timeout: 30000,
    });

    await tts.ttsPromise(text, tmpFile);

    const audioBuffer = await readFile(tmpFile);

    // Cleanup temp file
    await unlink(tmpFile).catch(() => {});

    return new Response(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": audioBuffer.length.toString(),
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("TTS error:", error);
    // Cleanup on error too
    await unlink(tmpFile).catch(() => {});
    return new Response("TTS failed", { status: 500 });
  }
}
