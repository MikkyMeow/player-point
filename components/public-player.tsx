"use client";

import { useEffect, useState } from "react";
import { AudioPlayer, type PlayerSection } from "@/components/audio-player";

export function PublicPlayer(props: { audioUrl: string; duration: number; sections: PlayerSection[]; storageKey: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => setLoading(false);
    audio.onerror = () => { setLoading(false); setError(true); };
    audio.src = props.audioUrl;
    return () => { audio.src = ""; };
  }, [props.audioUrl]);

  return (
    <section className="card stack" style={{ padding: "clamp(14px, 4vw, 24px)" }}>
      {loading && <div className="muted">Загружаем аудио…</div>}
      {error ? <div className="error">Не удалось загрузить аудио. Проверьте соединение и попробуйте обновить страницу.</div> : <AudioPlayer {...props} />}
    </section>
  );
}

