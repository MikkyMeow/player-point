"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Repeat2, RotateCcw, RotateCw } from "lucide-react";
import { formatTime } from "@/lib/format";

export type PlayerSection = {
  id: string;
  title: string;
  startTime: number;
  endTime: number | null;
  type: "point" | "section";
  sortOrder: number;
};

type Props = {
  audioUrl: string;
  duration: number;
  sections: PlayerSection[];
  storageKey?: string;
  editable?: boolean;
  onTimeChange?: (time: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  playRequest?: { time: number; requestId: number } | null;
  previewRequest?: { time: number; requestId: number } | null;
  loopPreviewRequest?: {
    startTime: number;
    endTime: number;
    requestId: number;
  } | null;
  loopActionRequest?: {
    sectionId: string;
    action: "play" | "pause";
    requestId: number;
  } | null;
};

const speeds = [0.5, 0.75, 0.9, 1, 1.1, 1.25];

export function AudioPlayer({ audioUrl, duration, sections, storageKey, editable, onTimeChange, onPlayingChange, playRequest, previewRequest, loopPreviewRequest, loopActionRequest }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const previewFrameRef = useRef<number | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loop, setLoop] = useState(false);
  const [, setLoops] = useState(0);
  const selected = useMemo(() => sections.find((item) => item.id === selectedId) ?? null, [sections, selectedId]);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved && typeof saved.currentTime === "number") {
        const restoredTime = Math.min(saved.currentTime, duration);
        setTime(restoredTime);
        if (audioRef.current) audioRef.current.currentTime = restoredTime;
      }
      if (speeds.includes(saved?.playbackRate)) setRate(saved.playbackRate);
      if (typeof saved?.selectedSectionId === "string") setSelectedId(saved.selectedSectionId);
      if (typeof saved?.loopEnabled === "boolean") setLoop(saved.loopEnabled);
    } catch { localStorage.removeItem(storageKey); }
  }, [storageKey, duration]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    // Restore only once after the audio element exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = rate;
  }, [rate]);

  useEffect(() => {
    if (!storageKey) return;
    const timer = window.setInterval(() => {
      const current = audioRef.current?.currentTime ?? time;
      localStorage.setItem(storageKey, JSON.stringify({ currentTime: current, playbackRate: rate, selectedSectionId: selectedId, loopEnabled: loop, updatedAt: Date.now() }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [storageKey, time, rate, selectedId, loop]);

  const seek = useCallback((value: number) => {
    const next = Math.max(0, Math.min(value, duration));
    if (audioRef.current) audioRef.current.currentTime = next;
    setTime(next); onTimeChange?.(next);
  }, [duration, onTimeChange]);

  const cancelPreview = useCallback(() => {
    if (previewFrameRef.current !== null) {
      cancelAnimationFrame(previewFrameRef.current);
      previewFrameRef.current = null;
    }
    if (audioRef.current) audioRef.current.volume = 1;
  }, []);

  useEffect(() => {
    if (!playRequest) return;
    cancelPreview();
    setLoop(false);
    setSelectedId(null);
    seek(playRequest.time);
    void audioRef.current?.play();
  }, [cancelPreview, playRequest, seek]);

  useEffect(() => {
    if (!previewRequest) return;
    const audio = audioRef.current;
    if (!audio) return;
    const previewAudio = audio;

    if (previewFrameRef.current !== null) {
      cancelAnimationFrame(previewFrameRef.current);
    }
    audio.pause();
    audio.volume = 1;
    seek(previewRequest.time);
    void audio.play();

    const startedAt = performance.now();
    const previewDuration = Math.min(3000, Math.max(0, (duration - previewRequest.time) * 1000));
    const fadeDuration = Math.min(700, previewDuration);

    function updatePreview(now: number) {
      const elapsed = now - startedAt;
      if (elapsed >= previewDuration) {
        previewAudio.pause();
        previewAudio.volume = 1;
        previewFrameRef.current = null;
        return;
      }
      const fadeStartsAt = previewDuration - fadeDuration;
      previewAudio.volume =
        elapsed > fadeStartsAt
          ? Math.max(0, (previewDuration - elapsed) / fadeDuration)
          : 1;
      previewFrameRef.current = requestAnimationFrame(updatePreview);
    }

    previewFrameRef.current = requestAnimationFrame(updatePreview);
    return () => {
      if (previewFrameRef.current !== null) {
        cancelAnimationFrame(previewFrameRef.current);
        previewFrameRef.current = null;
      }
      audio.volume = 1;
    };
  }, [duration, previewRequest, seek]);

  useEffect(() => {
    if (!loopPreviewRequest) return;
    const request = loopPreviewRequest;
    const audio = audioRef.current;
    if (!audio) return;
    const previewAudio = audio;

    cancelPreview();
    previewAudio.pause();
    previewAudio.volume = 1;

    const beforeEnd = Math.max(
      request.startTime,
      request.endTime - 1.5,
    );
    seek(beforeEnd);
    void previewAudio.play();

    let jumpedToStart = false;
    function updateLoopPreview() {
      if (!jumpedToStart && previewAudio.currentTime >= request.endTime) {
        jumpedToStart = true;
        previewAudio.currentTime = request.startTime;
        setTime(request.startTime);
        void previewAudio.play();
      }
      if (
        jumpedToStart &&
        previewAudio.currentTime >=
          Math.min(duration, request.startTime + 1.5)
      ) {
        previewAudio.pause();
        previewAudio.volume = 1;
        previewFrameRef.current = null;
        return;
      }
      previewFrameRef.current = requestAnimationFrame(updateLoopPreview);
    }

    previewFrameRef.current = requestAnimationFrame(updateLoopPreview);
    return () => cancelPreview();
  }, [cancelPreview, duration, loopPreviewRequest, seek]);

  useEffect(() => {
    if (!loopActionRequest) return;
    const audio = audioRef.current;
    if (!audio) return;
    if (loopActionRequest.action === "pause") {
      setLoop(false);
      audio.pause();
      return;
    }
    const item = sections.find(
      (section) =>
        section.id === loopActionRequest.sectionId &&
        section.type === "section" &&
        section.endTime !== null,
    );
    if (!item) return;
    cancelPreview();
    setSelectedId(item.id);
    setLoop(true);
    setLoops(0);
    seek(item.startTime);
    void audio.play();
  }, [cancelPreview, loopActionRequest, sections, seek]);

  async function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    cancelPreview();
    if (audio.paused) await audio.play(); else audio.pause();
  }

  async function playSection(item: PlayerSection, shouldLoop = false) {
    cancelPreview();
    setSelectedId(item.id); setLoop(shouldLoop && item.type === "section"); setLoops(0);
    seek(item.startTime);
    await audioRef.current?.play();
  }

  function handleTime() {
    const audio = audioRef.current;
    if (!audio) return;
    if (loop && selected?.type === "section" && selected.endTime !== null && audio.currentTime >= selected.endTime) {
      audio.currentTime = selected.startTime; setLoops((value) => value + 1);
    }
    setTime(audio.currentTime); onTimeChange?.(audio.currentTime);
  }

  return (
    <div className="stack">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onTimeUpdate={handleTime}
        onPlay={() => {
          setPlaying(true);
          onPlayingChange?.(true);
        }}
        onPause={() => {
          setPlaying(false);
          onPlayingChange?.(false);
        }}
        onEnded={() => {
          setPlaying(false);
          onPlayingChange?.(false);
        }}
      />
      <div aria-label="Временная шкала" style={{ position: "relative", height: 82, borderRadius: 14, overflow: "hidden", background: "#dde5de" }}>
        <div style={{ position: "absolute", inset: 0, opacity: .45, background: "repeating-linear-gradient(90deg, transparent 0 7px, #779184 8px 10px, transparent 11px 15px)" }} />
        {sections.map((item) => <button key={item.id} title={item.title} onClick={() => playSection(item)} style={{ position: "absolute", zIndex: 2, left: `${(item.startTime / duration) * 100}%`, top: item.type === "point" ? 10 : 46, width: item.type === "point" ? 3 : `${Math.max(((item.endTime! - item.startTime) / duration) * 100, 1)}%`, height: item.type === "point" ? 62 : 26, border: 0, borderRadius: 5, padding: 0, background: item.id === selectedId ? "var(--warm)" : "var(--accent)", cursor: "pointer" }} />)}
        <input aria-label="Позиция" type="range" min={0} max={duration} step={0.05} value={time} onChange={(event) => seek(Number(event.target.value))} style={{ position: "absolute", zIndex: 3, inset: 0, width: "100%", height: "100%", opacity: .01, cursor: "pointer" }} />
        <div style={{ position: "absolute", zIndex: 1, left: `${(time / duration) * 100}%`, top: 0, bottom: 0, width: 2, background: "#16251d" }} />
      </div>
      <div className="row" style={{ justifyContent: "center" }}>
        <button className="button secondary" aria-label="Назад на 5 секунд" onClick={() => seek(time - 5)}><RotateCcw size={19} />5</button>
        <button className="button" aria-label={playing ? "Пауза" : "Воспроизвести"} onClick={togglePlay} style={{ minWidth: 120 }}>{playing ? <><Pause />Пауза</> : <><Play />Играть</>}</button>
        <button className="button secondary" aria-label="Вперёд на 5 секунд" onClick={() => seek(time + 5)}>5<RotateCw size={19} /></button>
      </div>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>{formatTime(time)} <span className="muted">/ {formatTime(duration)}</span></strong>
        <label className="row" style={{ gap: 7 }}><span className="muted">Скорость</span><select className="input" aria-label="Скорость" value={rate} onChange={(event) => setRate(Number(event.target.value))} style={{ width: "auto", minHeight: 44 }}>{speeds.map((speed) => <option key={speed} value={speed}>{speed}×</option>)}</select></label>
      </div>
      {!editable && <div className="stack" style={{ gap: 10 }}>{sections.map((item) => <section key={item.id} className="card row" style={{ padding: 14, justifyContent: "space-between", borderColor: item.id === selectedId ? "var(--warm)" : "var(--line)" }}>
        <div><strong>{item.title}</strong><div className="muted">{formatTime(item.startTime)}{item.endTime !== null && `–${formatTime(item.endTime)}`}</div></div>
        <div className="row" style={{ gap: 8 }}><button className="button secondary" onClick={() => playSection(item)}>{item.type === "point" ? "Старт" : "Играть"}</button>{item.type === "section" && <button className="button" onClick={() => playSection(item, true)}><Repeat2 size={18} />Повтор</button>}</div>
      </section>)}</div>}
    </div>
  );
}
