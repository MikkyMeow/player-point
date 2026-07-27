"use client";

import type { Project, Section, ShareLink, Track } from "@prisma/client";
import Link from "next/link";
import {
  Check,
  Pause,
  Pencil,
  Play,
  Repeat2,
  Settings,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AudioPlayer } from "@/components/audio-player";
import { formatTime } from "@/lib/format";

type FullProject = Project & { track: Track & { sections: Section[] }; shareLink: ShareLink | null };

export function ProjectEditor({ initialProject }: { initialProject: FullProject }) {
  const router = useRouter();
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [project, setProject] = useState(initialProject);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(initialProject.title);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playRequest, setPlayRequest] = useState<{ time: number; requestId: number } | null>(null);
  const [previewRequest, setPreviewRequest] = useState<{ time: number; requestId: number } | null>(null);
  const [loopPreviewRequest, setLoopPreviewRequest] = useState<{
    startTime: number;
    endTime: number;
    requestId: number;
  } | null>(null);
  const [loopActionRequest, setLoopActionRequest] = useState<{
    sectionId: string;
    action: "play" | "pause";
    requestId: number;
  } | null>(null);
  const [activeLoopId, setActiveLoopId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pointSettings, setPointSettings] = useState<Section | null>(null);
  const [finishTime, setFinishTime] = useState<number | null>(null);
  const [pendingAudioFile, setPendingAudioFile] = useState<File | null>(null);
  const audioUrl = project.track.status === "ready" ? `/api/audio/${project.track.id}` : null;

  async function refresh() {
    const response = await fetch(`/api/projects/${project.id}`);
    if (response.ok) setProject(await response.json());
  }

  async function renameProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear();
    const title = titleDraft.trim();
    if (!title) return;
    const response = await fetch(`/api/projects/${project.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title }) });
    if (!response.ok) return setError("Не удалось переименовать проект");
    setEditingTitle(false);
    setMessage("Название сохранено");
    await refresh();
  }

  function clear() { setError(""); setMessage(""); }

  async function upload(file: File, deleteExistingPoints = false) {
    clear(); setProgress(0);
    const metadataResponse = await fetch(`/api/projects/${project.id}/upload-url`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ fileName: file.name, contentType: file.type, size: file.size }),
    });
    const metadata = await metadataResponse.json();
    if (!metadataResponse.ok) { setProgress(null); return setError(metadata.error); }
    const duration = await readDuration(file).catch(() => 0);
    if (!duration) { setProgress(null); return setError("Не удалось определить длительность аудио"); }
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", metadata.url);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.upload.onprogress = (event) => event.lengthComputable && setProgress(Math.round((event.loaded / event.total) * 100));
      xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("upload"));
      xhr.onerror = () => reject(new Error("upload"));
      xhr.send(file);
    }).catch(() => { throw new Error("Не удалось загрузить файл в хранилище"); });
    const complete = await fetch(`/api/projects/${project.id}/upload-complete`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ key: metadata.key, fileName: file.name, duration }),
    });
    if (!complete.ok) { setProgress(null); return setError("Файл загружен, но не удалось сохранить его данные"); }
    if (deleteExistingPoints) {
      await Promise.all(
        project.track.sections.map((item) =>
          fetch(`/api/projects/${project.id}/sections/${item.id}`, {
            method: "DELETE",
          }),
        ),
      );
    }
    setPendingAudioFile(null);
    setProgress(null);
    setMessage(
      deleteExistingPoints
        ? "Аудио заменено, точки удалены"
        : "Аудио загружено",
    );
    await refresh();
  }

  function chooseAudio(file: File) {
    clear();
    if (project.track.audioKey && project.track.sections.length > 0) {
      setPendingAudioFile(file);
      return;
    }
    void upload(file).catch((reason: Error) => {
      setProgress(null);
      setError(reason.message);
    });
  }

  async function createPoint() {
    clear();
    const title = window.prompt("Название временной точки");
    if (!title) return;
    const response = await fetch(`/api/projects/${project.id}/sections`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        startTime: currentTime,
        endTime: null,
        type: "point",
      }),
    });
    const result = await response.json();
    if (!response.ok) return setError(result.error ?? "Не удалось сохранить разметку");
    await refresh();
  }

  async function attachFinish(point: Section) {
    if (finishTime === null || finishTime <= point.startTime) return;
    clear();
    const response = await fetch(
      `/api/projects/${project.id}/sections/${point.id}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: point.title,
          startTime: point.startTime,
          endTime: finishTime,
          type: "section",
          sortOrder: point.sortOrder,
        }),
      },
    );
    const result = await response.json();
    if (!response.ok) {
      setError(result.error ?? "Не удалось сохранить конечную точку");
      return;
    }
    setFinishTime(null);
    setMessage("Конечная точка привязана");
    await refresh();
  }

  async function savePoint(
    item: Section,
    title: string,
    startTime: number,
    endTime: number | null,
  ) {
    clear();
    const response = await fetch(`/api/projects/${project.id}/sections/${item.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        startTime,
        endTime,
        type: endTime === null ? "point" : "section",
        sortOrder: item.sortOrder,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error ?? "Не удалось сохранить точку");
      return false;
    }
    setPointSettings(null);
    setMessage(endTime === null ? "Точка сохранена" : "Луп сохранён");
    await refresh();
    return true;
  }

  async function removeSection(id: string) {
    if (!window.confirm("Удалить эту метку?")) return;
    await fetch(`/api/projects/${project.id}/sections/${id}`, { method: "DELETE" });
    setPointSettings(null);
    await refresh();
  }

  async function share() {
    const response = await fetch(`/api/projects/${project.id}/share`, { method: "POST" });
    if (!response.ok) return setError("Не удалось создать ссылку");
    await refresh();
  }

  async function copyShare() {
    if (!project.shareLink) return;
    await navigator.clipboard.writeText(`${window.location.origin}/s/${project.shareLink.token}`);
    setMessage("Ссылка скопирована");
  }

  async function disableShare() {
    if (!window.confirm("Отключить публичную ссылку?")) return;
    await fetch(`/api/projects/${project.id}/share`, { method: "DELETE" }); await refresh();
  }

  async function removeProject() {
    if (!window.confirm(`Удалить проект «${project.title}» и его аудио?`)) return;
    await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    router.push("/dashboard"); router.refresh();
  }

  function previewPoint(time: number) {
    setPreviewRequest((previous) => ({
      time,
      requestId: (previous?.requestId ?? 0) + 1,
    }));
  }

  function previewLoop(startTime: number, endTime: number) {
    setLoopPreviewRequest((previous) => ({
      startTime,
      endTime,
      requestId: (previous?.requestId ?? 0) + 1,
    }));
  }

  function toggleRowLoop(item: Section) {
    const shouldPause = activeLoopId === item.id;
    setLoopActionRequest((previous) => ({
      sectionId: item.id,
      action: shouldPause ? "pause" : "play",
      requestId: (previous?.requestId ?? 0) + 1,
    }));
    setActiveLoopId(shouldPause ? null : item.id);
  }

  return <div className="stack" style={{ gap: 22 }}>
    <div className="row" style={{ justifyContent: "space-between" }}>
      <div style={{ flex: 1 }}>
        <Link href="/dashboard" className="muted">← Все проекты</Link>
        {editingTitle ? (
          <form className="row" onSubmit={renameProject} style={{ marginTop: 8 }}>
            <input
              className="input"
              aria-label="Название проекта"
              value={titleDraft}
              onChange={(event) => setTitleDraft(event.target.value)}
              maxLength={100}
              autoFocus
              required
              style={{ width: "min(100%, 480px)" }}
            />
            <button className="button" aria-label="Сохранить название">
              <Check size={20} />
            </button>
            <button
              type="button"
              className="button secondary"
              aria-label="Отменить изменение названия"
              onClick={() => {
                setTitleDraft(project.title);
                setEditingTitle(false);
              }}
            >
              <X size={20} />
            </button>
          </form>
        ) : (
          <div className="row" style={{ marginTop: 8 }}>
            <h1 style={{ margin: 0 }}>{project.title}</h1>
          </div>
        )}
        {project.track.fileName && (
          <div className="muted" style={{ marginTop: 9 }}>
            Файл: {project.track.fileName}
          </div>
        )}
      </div>
      <div className="row" style={{ alignSelf: "flex-start", gap: 8 }}>
        <button
          className="button secondary"
          aria-label="Изменить название проекта"
          title="Изменить название"
          onClick={() => setEditingTitle(true)}
          style={{ paddingInline: 12 }}
        >
          <Pencil size={20} />
        </button>
        <button
          className="button secondary"
          aria-label={project.track.audioKey ? "Заменить аудио" : "Загрузить аудио"}
          title={project.track.audioKey ? "Заменить аудио" : "Загрузить аудио"}
          onClick={() => audioInputRef.current?.click()}
          style={{ paddingInline: 12 }}
        >
          <Upload size={20} />
        </button>
        <button
          className="button danger"
          aria-label="Удалить проект"
          title="Удалить проект"
          onClick={removeProject}
          style={{ paddingInline: 12 }}
        >
          <Trash2 size={20} />
        </button>
      </div>
    </div>
    <input
      ref={audioInputRef}
      type="file"
      accept=".mp3,.m4a,.wav,.ogg,.webm,audio/*"
      hidden
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.currentTarget.value = "";
        if (file) chooseAudio(file);
      }}
    />
    {(error || message) && <div className={error ? "error" : "success"}>{error || message}</div>}
    {progress !== null && (
      <div className="card" style={{ padding: 20 }}>
        <div className="muted">Загрузка: {progress}%</div>
        <progress value={progress} max={100} style={{ width: "100%" }} />
      </div>
    )}
    {audioUrl && project.track.duration && <section className="card stack" style={{ padding: 20 }}>
      <div><div className="eyebrow">Редактор</div><h2 style={{ margin: "5px 0 0" }}>Разметка трека</h2></div>
      <AudioPlayer
        audioUrl={audioUrl}
        duration={project.track.duration}
        sections={project.track.sections}
        editable
        onTimeChange={setCurrentTime}
        onPlayingChange={(playing) => {
          setIsPlaying(playing);
          if (!playing) setActiveLoopId(null);
        }}
        playRequest={playRequest}
        previewRequest={previewRequest}
        loopPreviewRequest={loopPreviewRequest}
        loopActionRequest={loopActionRequest}
      />
      <div className="row">
        <button className="button secondary" onClick={createPoint}>
          Добавить точку на {formatTime(currentTime)}
        </button>
        <button
          className="button"
          disabled={
            isPlaying ||
            !project.track.sections.some(
              (item) => item.type === "point" && item.startTime < currentTime,
            )
          }
          onClick={() => setFinishTime(currentTime)}
        >
          Сохранить конечную точку
        </button>
      </div>
      <div className="stack" style={{ gap: 8 }}>{project.track.sections.map((item) => <div key={item.id} className="row" style={{ padding: 12, background: "#f0f1eb", borderRadius: 12 }}>
        <button
          type="button"
          onClick={() => {
            setActiveLoopId(null);
            setPlayRequest({ time: item.startTime, requestId: Date.now() });
          }}
          aria-label={`Играть с ${item.title}`}
          style={{ flex: 1, minHeight: 44, border: 0, background: "transparent", padding: 0, textAlign: "left", color: "inherit", cursor: "pointer" }}
        >
          <strong>{item.title}</strong>
          <div className="muted">{formatTime(item.startTime)}{item.endTime !== null && `–${formatTime(item.endTime)}`}</div>
        </button>
        {item.type === "section" && item.endTime !== null && (
          <button
            className={activeLoopId === item.id ? "button" : "button secondary"}
            aria-label={`${activeLoopId === item.id ? "Пауза" : "Луп"} ${item.title}`}
            onClick={() => toggleRowLoop(item)}
          >
            {activeLoopId === item.id ? <Pause size={19} /> : <Repeat2 size={19} />}
            {activeLoopId === item.id ? "Пауза" : "Луп"}
          </button>
        )}
        <button
          className="button secondary"
          aria-label={`Настройки точки ${item.title}`}
          title="Настройки точки"
          onClick={() => setPointSettings(item)}
        >
          <Settings size={20} />
        </button>
      </div>)}</div>
    </section>}
    <section className="card stack" style={{ padding: 20 }}>
      <div><div className="eyebrow">Общий доступ</div><h2 style={{ margin: "5px 0 0" }}>Ссылка для музыкантов</h2></div>
      {!project.shareLink ? <button className="button" onClick={share}>Создать публичную ссылку</button> : <>
        <input className="input" readOnly value={`/s/${project.shareLink.token}`} />
        <div className="row"><button className="button" onClick={copyShare}>Копировать</button><button className="button secondary" onClick={share}>Пересоздать</button><button className="button danger" onClick={disableShare}>Отключить</button></div>
      </>}
    </section>
    {pointSettings && (
      <PointSettingsModal
        key={pointSettings.id}
        point={pointSettings}
        duration={project.track.duration ?? 0}
        onClose={() => setPointSettings(null)}
        onSave={(title, startTime, endTime) =>
          savePoint(pointSettings, title, startTime, endTime)
        }
        onDelete={() => removeSection(pointSettings.id)}
        onPreview={previewPoint}
        onLoopPreview={previewLoop}
      />
    )}
    {finishTime !== null && (
      <FinishPointModal
        finishTime={finishTime}
        points={project.track.sections.filter(
          (item) => item.type === "point" && item.startTime < finishTime,
        )}
        onClose={() => setFinishTime(null)}
        onSelect={attachFinish}
      />
    )}
    {pendingAudioFile && (
      <ReplaceAudioModal
        fileName={pendingAudioFile.name}
        pointCount={project.track.sections.length}
        onCancel={() => setPendingAudioFile(null)}
        onKeep={() => {
          const file = pendingAudioFile;
          setPendingAudioFile(null);
          void upload(file, false).catch((reason: Error) => {
            setPendingAudioFile(null);
            setProgress(null);
            setError(reason.message);
          });
        }}
        onDelete={() => {
          const file = pendingAudioFile;
          setPendingAudioFile(null);
          void upload(file, true).catch((reason: Error) => {
            setPendingAudioFile(null);
            setProgress(null);
            setError(reason.message);
          });
        }}
      />
    )}
  </div>;
}

function ReplaceAudioModal({
  fileName,
  pointCount,
  onCancel,
  onKeep,
  onDelete,
}: {
  fileName: string;
  pointCount: number;
  onCancel: () => void;
  onKeep: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      style={{
        position: "fixed",
        zIndex: 60,
        inset: 0,
        display: "grid",
        placeItems: "center",
        padding: 16,
        background: "rgba(15, 25, 20, .58)",
      }}
    >
      <section
        className="card stack"
        role="dialog"
        aria-modal="true"
        aria-labelledby="replace-audio-title"
        style={{ width: "min(100%, 560px)", padding: 22 }}
      >
        <div>
          <div className="eyebrow">Замена аудио</div>
          <h2 id="replace-audio-title" style={{ margin: "5px 0 0" }}>
            Что сделать с точками?
          </h2>
        </div>
        <p style={{ margin: 0 }}>
          В проекте {pointCount} {pointCount === 1 ? "точка" : "точек"}. После
          загрузки файла «{fileName}» их позиции могут не совпасть с новым аудио.
        </p>
        <div className="stack" style={{ gap: 10 }}>
          <button className="button" onClick={onKeep}>
            Загрузить и оставить точки
          </button>
          <button className="button danger" onClick={onDelete}>
            Загрузить и удалить все точки
          </button>
          <button className="button secondary" onClick={onCancel}>
            Отмена
          </button>
        </div>
      </section>
    </div>
  );
}

function FinishPointModal({
  finishTime,
  points,
  onClose,
  onSelect,
}: {
  finishTime: number;
  points: Section[];
  onClose: () => void;
  onSelect: (point: Section) => Promise<void>;
}) {
  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        zIndex: 55,
        inset: 0,
        display: "grid",
        placeItems: "center",
        padding: 16,
        background: "rgba(15, 25, 20, .58)",
      }}
    >
      <section
        className="card stack"
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-point-title"
        style={{ width: "min(100%, 520px)", maxHeight: "calc(100vh - 24px)", overflowY: "auto", padding: 22 }}
      >
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <div className="eyebrow">Конец · {formatTime(finishTime)}</div>
            <h2 id="finish-point-title" style={{ margin: "5px 0 0" }}>
              Выберите начальную точку
            </h2>
          </div>
          <button className="button secondary" aria-label="Закрыть выбор точки" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Конечная граница будет привязана к выбранной точке и образует луп.
        </p>
        <div className="stack" style={{ gap: 8 }}>
          {points.map((point) => (
            <button
              key={point.id}
              type="button"
              className="button secondary"
              onClick={() => void onSelect(point)}
              style={{ justifyContent: "space-between", textAlign: "left" }}
            >
              <span>{point.title}</span>
              <span>{formatTime(point.startTime)} → {formatTime(finishTime)}</span>
            </button>
          ))}
        </div>
        <button className="button secondary" onClick={onClose}>Отмена</button>
      </section>
    </div>
  );
}

function PointSettingsModal({
  point,
  duration,
  onClose,
  onSave,
  onDelete,
  onPreview,
  onLoopPreview,
}: {
  point: Section;
  duration: number;
  onClose: () => void;
  onSave: (
    title: string,
    startTime: number,
    endTime: number | null,
  ) => Promise<boolean>;
  onDelete: () => Promise<void>;
  onPreview: (startTime: number) => void;
  onLoopPreview: (startTime: number, endTime: number) => void;
}) {
  const [title, setTitle] = useState(point.title);
  const [startTime, setStartTime] = useState(point.startTime);
  const [endTime, setEndTime] = useState<number | null>(point.endTime);
  const [busy, setBusy] = useState(false);

  function previewStart(next: number) {
    if (endTime !== null && endTime > next) onLoopPreview(next, endTime);
    else onPreview(next);
  }

  function adjustStart(delta: number) {
    setStartTime((value) => {
      const next = Math.min(
        Math.max(0, (endTime ?? duration) - 0.001),
        Math.max(0, Math.round((value + delta) * 1000) / 1000),
      );
      previewStart(next);
      return next;
    });
  }

  function adjustEnd(delta: number) {
    setEndTime((value) => {
      const next = Math.min(
        duration,
        Math.max(
          startTime + 0.001,
          Math.round(((value ?? startTime + 1) + delta) * 1000) / 1000,
        ),
      );
      onLoopPreview(startTime, next);
      return next;
    });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const saved = await onSave(title, startTime, endTime);
    if (!saved) setBusy(false);
  }

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        zIndex: 50,
        inset: 0,
        display: "grid",
        placeItems: "center",
        padding: 16,
        background: "rgba(15, 25, 20, .58)",
      }}
    >
      <section
        className="card stack"
        role="dialog"
        aria-modal="true"
        aria-labelledby="point-settings-title"
        style={{ width: "min(100%, 560px)", maxHeight: "calc(100vh - 24px)", overflowY: "auto", padding: 22 }}
      >
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <div className="eyebrow">Временная точка</div>
            <h2 id="point-settings-title" style={{ margin: "5px 0 0" }}>Настройки точки</h2>
          </div>
          <button className="button secondary" aria-label="Закрыть настройки" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form className="stack" onSubmit={submit}>
          <label className="label">
            Название
            <input
              className="input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={100}
              autoFocus
              required
            />
          </label>
          <div className="label">
            Точное время начала, секунды
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <input
                className="input"
                aria-label="Точное время начала, секунды"
                type="number"
                min={0}
                max={(endTime ?? duration) - 0.001}
                step="any"
                value={startTime}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setStartTime(next);
                  if (
                    Number.isFinite(next) &&
                    next >= 0 &&
                    next < (endTime ?? duration)
                  ) {
                    previewStart(next);
                  }
                }}
                required
              />
              <button
                type="button"
                className="button"
                aria-label="Проверить начало"
                title={endTime === null ? "Проиграть 3 секунды" : "Проверить переход лупа"}
                onClick={() => previewStart(startTime)}
                style={{ flex: "0 0 48px", paddingInline: 12 }}
              >
                <Play size={20} />
              </button>
            </div>
          </div>
          <div className="muted">Позиция: {formatTime(startTime)} · {startTime.toFixed(2)} с</div>
          <div className="row" aria-label="Точная настройка начала">
            <button type="button" className="button secondary" onClick={() => adjustStart(-0.1)}>−0.1</button>
            <button type="button" className="button secondary" onClick={() => adjustStart(-0.01)}>−0.01</button>
            <button type="button" className="button secondary" onClick={() => adjustStart(0.01)}>+0.01</button>
            <button type="button" className="button secondary" onClick={() => adjustStart(0.1)}>+0.1</button>
          </div>
          {endTime === null ? (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                const next = Math.min(duration, startTime + 3);
                setEndTime(next);
                onLoopPreview(startTime, next);
              }}
            >
              Добавить конечную точку для лупа
            </button>
          ) : (
            <div className="stack" style={{ paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <div className="label">
                Точное время конца, секунды
                <div className="row" style={{ flexWrap: "nowrap" }}>
                  <input
                    className="input"
                    aria-label="Точное время конца, секунды"
                    type="number"
                    min={startTime + 0.001}
                    max={duration}
                    step="any"
                    value={endTime}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      setEndTime(next);
                      if (
                        Number.isFinite(next) &&
                        next > startTime &&
                        next <= duration
                      ) {
                        onLoopPreview(startTime, next);
                      }
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="button"
                    aria-label="Проверить переход лупа"
                    title="1.5 секунды до конца и 1.5 секунды с начала"
                    onClick={() => onLoopPreview(startTime, endTime)}
                    style={{ flex: "0 0 48px", paddingInline: 12 }}
                  >
                    <Play size={20} />
                  </button>
                </div>
              </div>
              <div className="muted">Позиция: {formatTime(endTime)} · {endTime.toFixed(2)} с</div>
              <div className="row" aria-label="Точная настройка конца">
                <button type="button" className="button secondary" onClick={() => adjustEnd(-0.1)}>−0.1</button>
                <button type="button" className="button secondary" onClick={() => adjustEnd(-0.01)}>−0.01</button>
                <button type="button" className="button secondary" onClick={() => adjustEnd(0.01)}>+0.01</button>
                <button type="button" className="button secondary" onClick={() => adjustEnd(0.1)}>+0.1</button>
              </div>
              <button type="button" className="button secondary" onClick={() => setEndTime(null)}>
                Убрать конечную точку
              </button>
            </div>
          )}
          <div className="row" style={{ justifyContent: "space-between", marginTop: 4 }}>
            <button type="button" className="button danger" onClick={() => void onDelete()}>
              Удалить точку
            </button>
            <div className="row">
              <button type="button" className="button secondary" onClick={onClose}>Отмена</button>
              <button className="button" disabled={busy}>{busy ? "Сохраняем…" : "Сохранить"}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

function readDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const audio = document.createElement("audio");
    const url = URL.createObjectURL(file);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => { const duration = audio.duration; URL.revokeObjectURL(url); resolve(duration); };
    audio.onerror = () => { URL.revokeObjectURL(url); reject(new Error("metadata")); };
    audio.src = url;
  });
}
