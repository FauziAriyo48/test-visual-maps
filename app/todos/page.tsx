"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import Header from "../components/Header";

type WorkspaceMode = "note" | "draw";
type Tool = "pen" | "eraser";
type Point = { x: number; y: number };
type Stroke = { points: Point[]; color: string; width: number; erase?: boolean };
type SavedWorkspace = { note: string; strokes: Stroke[] };

const colors = ["#17211e", "#f8f5ed", "#ef4444", "#f97316", "#facc15", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7", "#ec4899"];

export default function TodosPage() {
  const [mode, setMode] = useState<WorkspaceMode>("note");
  const [note, setNote] = useState("");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[]>([]);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(colors[0]);
  const [brushSize, setBrushSize] = useState(4);
  const [saveState, setSaveState] = useState<"loading" | "saved" | "saving">("loading");
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<Stroke | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const loadSequenceRef = useRef(0);

  const loadWorkspace = useCallback(async (nextUserId: string | null) => {
    const sequence = loadSequenceRef.current + 1;
    loadSequenceRef.current = sequence;
    setWorkspaceReady(false);
    setUserId(nextUserId);
    setErrorMessage(null);
    setSaveState(nextUserId ? "loading" : "saved");
    setNote("");
    setStrokes([]);
    strokesRef.current = [];
    setRedoStack([]);

    if (!nextUserId) {
      setAuthLoading(false);
      return;
    }

    try {
      const { data, error } = await createClient()
        .from("todo_workspaces")
        .select("note, strokes")
        .eq("user_uuid", nextUserId)
        .maybeSingle();
      if (error) throw error;
      if (sequence !== loadSequenceRef.current) return;

      const saved: SavedWorkspace = {
        note: typeof data?.note === "string" ? data.note : "",
        strokes: Array.isArray(data?.strokes) ? data.strokes as Stroke[] : [],
      };
      setNote(saved.note);
      setStrokes(saved.strokes);
      strokesRef.current = saved.strokes;
      setSaveState("saved");
      setWorkspaceReady(true);
      setAuthLoading(false);
    } catch (cause) {
      if (sequence !== loadSequenceRef.current) return;
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal memuat workspace.");
      setSaveState("saved");
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    let authEventReceived = false;
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true;
      if (isMounted) void loadWorkspace(session?.user.id ?? null);
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!isMounted || authEventReceived) return;
      if (error) {
        setErrorMessage(error.message);
        setAuthLoading(false);
        return;
      }
      void loadWorkspace(data.user?.id ?? null);
    }).catch((cause: unknown) => {
      if (!isMounted || authEventReceived) return;
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal memeriksa sesi akun.");
      setAuthLoading(false);
    });

    return () => {
      isMounted = false;
      loadSequenceRef.current += 1;
      subscription.unsubscribe();
    };
  }, [loadWorkspace]);

  useEffect(() => {
    if (!workspaceReady || !userId) return;
    const timeout = window.setTimeout(() => {
      const supabase = createClient();
      void supabase.from("todo_workspaces").upsert({
        user_uuid: userId,
        note,
        strokes,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_uuid" }).then(({ error }) => {
        if (error) {
          setErrorMessage(error.message);
          setSaveState("saving");
          return;
        }
        setErrorMessage(null);
        setSaveState("saved");
      });
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [note, strokes, userId, workspaceReady]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);
    context.fillStyle = "#f8f7f3";
    context.fillRect(0, 0, rect.width, rect.height);

    for (const stroke of strokesRef.current) {
      const first = stroke.points[0];
      if (!first) continue;
      context.save();
      context.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
      context.strokeStyle = stroke.color;
      context.fillStyle = stroke.color;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.lineWidth = stroke.width;
      if (stroke.points.length === 1) {
        context.beginPath();
        context.arc(first.x, first.y, stroke.width / 2, 0, Math.PI * 2);
        context.fill();
      } else {
        context.beginPath();
        context.moveTo(first.x, first.y);
        for (let index = 1; index < stroke.points.length; index += 1) {
          const point = stroke.points[index];
          context.lineTo(point.x, point.y);
        }
        context.stroke();
      }
      context.restore();
    }
  }, []);

  useEffect(() => {
    if (mode !== "draw" || !workspaceReady) return;
    redraw();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [mode, redraw, workspaceReady]);

  function canvasPoint(event: React.PointerEvent<HTMLCanvasElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function startStroke(event: React.PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = canvasPoint(event);
    drawingRef.current = true;
    setSaveState("saving");
    currentStrokeRef.current = { points: [point], color, width: brushSize, erase: tool === "eraser" };
    strokesRef.current = [...strokesRef.current, currentStrokeRef.current];
    redraw();
  }

  function continueStroke(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    currentStrokeRef.current.points.push(canvasPoint(event));
    redraw();
  }

  function finishStroke() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    currentStrokeRef.current = null;
    const nextStrokes = [...strokesRef.current];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
    setRedoStack([]);
  }

  function undo() {
    if (!strokesRef.current.length) return;
    const nextStrokes = strokesRef.current.slice(0, -1);
    const undone = strokesRef.current[strokesRef.current.length - 1];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
    setRedoStack((current) => [...current, undone]);
    requestAnimationFrame(redraw);
  }

  function redo() {
    if (!redoStack.length) return;
    const stroke = redoStack[redoStack.length - 1];
    const nextStrokes = [...strokesRef.current, stroke];
    strokesRef.current = nextStrokes;
    setStrokes(nextStrokes);
    setRedoStack((current) => current.slice(0, -1));
    requestAnimationFrame(redraw);
  }

  function clearCanvas() {
    if (!strokesRef.current.length || !window.confirm("Hapus semua gambar di kanvas?")) return;
    strokesRef.current = [];
    setStrokes([]);
    setRedoStack([]);
    requestAnimationFrame(redraw);
  }

  async function saveNow() {
    if (!userId || !workspaceReady) return;
    setSaveState("saving");
    const { error } = await createClient().from("todo_workspaces").upsert({
      user_uuid: userId,
      note,
      strokes,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_uuid" });
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    setErrorMessage(null);
    setSaveState("saved");
  }

  function retryLoad() {
    if (userId) void loadWorkspace(userId);
  }

  function downloadNote() {
    const blob = new Blob([note], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "catatan-courtline.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function downloadDrawing() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const anchor = document.createElement("a");
    anchor.download = "gambar-courtline.png";
    anchor.href = canvas.toDataURL("image/png");
    anchor.click();
  }

  return (
    <div className="workspace-app">
      <Header />
      {authLoading || (userId !== null && !workspaceReady && !errorMessage) ? (
        <main className="workspace-auth-state" role="status">Memuat workspace...</main>
      ) : !userId ? (
        <main className="workspace-auth-state">
          <section className="workspace-login-card">
            <span className="workspace-eyebrow">WORKSPACE PRIBADI</span>
            <h1>Masuk untuk membuka catatan</h1>
            <p>Catatan dan gambar disimpan dengan aman di akunmu, dan tidak dibagikan ke akun lain.</p>
            {errorMessage && <p className="workspace-error" role="alert">{errorMessage}</p>}
            <Link href="/login" className="workspace-save-button">Masuk ke akun</Link>
          </section>
        </main>
      ) : (
      <main className="workspace-main">
        <section className="workspace-shell" aria-label="Workspace catatan dan gambar">
          <header className="workspace-toolbar">
            <div className="workspace-heading">
              <span className="workspace-eyebrow">RUANG KERJA HARIAN</span>
              <h1>Catatan &amp; gambar</h1>
            </div>
            <div className="workspace-actions">
              {errorMessage && <span className="workspace-error" role="alert">{errorMessage}</span>}
              <span className={`workspace-save-state ${saveState}`} role="status">
                <i />{saveState === "saving" ? "Menyimpan..." : saveState === "loading" ? "Memuat..." : "Tersimpan"}
              </span>
              <button type="button" className="workspace-save-button" onClick={saveNow} disabled={!workspaceReady}>Simpan</button>
            </div>
          </header>

          <div className="workspace-tabs" role="tablist" aria-label="Mode workspace">
            <button type="button" role="tab" aria-selected={mode === "note"} className={mode === "note" ? "active" : ""} onClick={() => setMode("note")}>
              <span aria-hidden="true">▤</span> Catatan
            </button>
            <button type="button" role="tab" aria-selected={mode === "draw"} className={mode === "draw" ? "active" : ""} onClick={() => setMode("draw")}>
              <span aria-hidden="true">✎</span> Gambar
            </button>
            <span className="workspace-tabs-spacer" />
            <span className="workspace-hint">Autosimpan ke akun CourtLine</span>
          </div>

          {errorMessage && !workspaceReady && (
            <div className="workspace-load-error" role="alert">
              <p>Workspace gagal dimuat. Periksa koneksi lalu coba lagi.</p>
              <button type="button" onClick={retryLoad}>Coba lagi</button>
            </div>
          )}

          {mode === "note" ? (
            <section className="note-workspace" aria-label="Editor catatan">
              <label className="sr-only" htmlFor="everyday-note">Isi catatan</label>
              <textarea
                id="everyday-note"
                value={note}
                disabled={!workspaceReady}
                onChange={(event) => { setSaveState("saving"); setNote(event.target.value); }}
                placeholder="Mulai tulis ide, daftar tugas, catatan belanja, atau rencana bulanan..."
                spellCheck
              />
              <footer className="note-footer">
                <span>{note.length.toLocaleString("id-ID")} karakter</span>
                <button type="button" onClick={downloadNote} disabled={!note}>Unduh .txt</button>
              </footer>
            </section>
          ) : (
            <section className="draw-workspace" aria-label="Kanvas gambar">
              <div className="draw-toolbar" role="toolbar" aria-label="Alat menggambar">
                <div className="draw-tool-group">
                  <button type="button" className={`draw-tool-button ${tool === "pen" ? "active" : ""}`} onClick={() => setTool("pen")} aria-pressed={tool === "pen"}>
                    <span aria-hidden="true">✎</span> Pena
                  </button>
                  <button type="button" className={`draw-tool-button ${tool === "eraser" ? "active" : ""}`} onClick={() => setTool("eraser")} aria-pressed={tool === "eraser"}>
                    <span aria-hidden="true">▱</span> Penghapus
                  </button>
                </div>
                <div className="draw-size-control">
                  <label htmlFor="brush-size">Ukuran</label>
                  <input id="brush-size" type="range" min="1" max="32" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} />
                  <span>{brushSize}px</span>
                </div>
                <div className="draw-colors" aria-label="Warna pena">
                  {colors.map((item) => <button key={item} type="button" aria-label={`Warna ${item}`} aria-pressed={color === item} className={color === item ? "selected" : ""} style={{ "--swatch": item } as React.CSSProperties} onClick={() => { setColor(item); setTool("pen"); }} />)}
                  <label className="custom-color-label" title="Pilih warna khusus">
                    <span aria-hidden="true">＋</span>
                    <input type="color" value={color} aria-label="Pilih warna khusus" onChange={(event) => { setColor(event.target.value); setTool("pen"); }} />
                  </label>
                </div>
                <div className="draw-history">
                  <button type="button" onClick={undo} disabled={!strokes.length} aria-label="Urungkan" title="Urungkan">↶</button>
                  <button type="button" onClick={redo} disabled={!redoStack.length} aria-label="Ulangi" title="Ulangi">↷</button>
                  <button type="button" onClick={clearCanvas} disabled={!strokes.length} aria-label="Bersihkan kanvas" title="Bersihkan kanvas">⌫</button>
                  <button type="button" className="download-drawing" onClick={downloadDrawing}>Unduh PNG</button>
                </div>
              </div>
              <div className="canvas-wrap">
                <canvas
                  ref={canvasRef}
                  aria-label="Kanvas kosong untuk menggambar dengan mouse, stylus, atau sentuhan"
                  style={{ pointerEvents: workspaceReady ? "auto" : "none" }}
                  onPointerDown={startStroke}
                  onPointerMove={continueStroke}
                  onPointerUp={finishStroke}
                  onPointerCancel={finishStroke}
                  onLostPointerCapture={finishStroke}
                />
              </div>
              <footer className="draw-footer">Gambar dengan mouse, stylus, atau sentuhan. Perubahan tersimpan ke akunmu.</footer>
            </section>
          )}
        </section>
      </main>
      )}
    </div>
  );
}