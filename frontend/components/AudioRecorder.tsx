"use client";

import { useEffect, useRef, useState } from "react";

import { labelClass, secondaryButtonClass } from "@/components/ui";
import { useServices } from "@/lib/apiContext";
import { concat, encodeWav, resample, WAV_SAMPLE_RATE } from "@/lib/wav";

const BUFFER_SIZE = 4096;

interface Capture {
  stream: MediaStream;
  context: AudioContext;
  node: ScriptProcessorNode;
  chunks: Float32Array[];
  timer: ReturnType<typeof setInterval>;
}

/** Record in the browser (encoded as WAV) or upload a file. Reports the chosen audio, or null when cleared. */
export function AudioRecorder({ onAudio, disabled }: { onAudio: (audio: Blob | null) => void; disabled?: boolean }) {
  const { recordMaxSeconds } = useServices();
  const capture = useRef<Capture | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  async function start() {
    setMicError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMicError("Microphone access was blocked. Allow it in the browser, or upload a recording.");
      return;
    }
    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const node = context.createScriptProcessor(BUFFER_SIZE, 1, 1);
    const chunks: Float32Array[] = [];
    node.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    source.connect(node);
    node.connect(context.destination);
    const started = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      setSeconds(elapsed);
      if (elapsed >= recordMaxSeconds) void stop();
    }, 250);
    capture.current = { stream, context, node, chunks, timer };
    setSeconds(0);
    setRecording(true);
    setChosen(null);
    onAudio(null);
  }

  async function stop() {
    const c = capture.current;
    if (!c) return;
    capture.current = null;
    clearInterval(c.timer);
    c.node.disconnect();
    c.stream.getTracks().forEach((t) => t.stop());
    const rate = c.context.sampleRate;
    await c.context.close();
    setRecording(false);
    const wav = encodeWav(resample(concat(c.chunks), rate, WAV_SAMPLE_RATE), WAV_SAMPLE_RATE);
    setChosen("Recording ready");
    onAudio(wav);
  }

  useEffect(
    () => () => {
      const c = capture.current;
      if (!c) return;
      clearInterval(c.timer);
      c.stream.getTracks().forEach((t) => t.stop());
      void c.context.close();
    },
    [],
  );

  function onFile(file: File | undefined) {
    setChosen(file ? file.name : null);
    onAudio(file ?? null);
  }

  return (
    <div className="flex flex-col gap-2">
      <span className={labelClass}>Voice</span>
      <div className="flex flex-wrap items-center gap-3">
        {recording ? (
          <button type="button" className={secondaryButtonClass} onClick={() => void stop()}>
            Stop ({seconds}s / {recordMaxSeconds}s)
          </button>
        ) : (
          <button type="button" className={secondaryButtonClass} disabled={disabled} onClick={() => void start()}>
            Record
          </button>
        )}
        <label className={`${secondaryButtonClass} cursor-pointer`}>
          Upload file
          <input
            type="file"
            accept="audio/*"
            className="sr-only"
            disabled={disabled || recording}
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        {recording && <span className="text-sm text-danger-500">● Recording</span>}
        {chosen && !recording && <span className="text-sm text-text-300">{chosen}</span>}
      </div>
      {micError && <p className="text-sm text-warn-500">{micError}</p>}
    </div>
  );
}
