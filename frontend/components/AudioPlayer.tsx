"use client";

import { useEffect, useState } from "react";

import { useServices } from "@/lib/apiContext";

/** Plays an audio file from GET /audio/{file}: fetched with the Bearer token, played from an object URL. */
export function AudioPlayer({ file, label }: { file: string; label: string }) {
  const { api } = useServices();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let live = true;
    api
      .getBlob(`/audio/${encodeURIComponent(file)}`)
      .then((blob) => {
        if (!live) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [api, file]);

  if (failed) return <p className="text-sm text-text-500">Audio unavailable.</p>;
  if (!url) return <p className="text-sm text-text-500">Loading audio…</p>;
  return <audio controls src={url} aria-label={label} className="w-full" />;
}
