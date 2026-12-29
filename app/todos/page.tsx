"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Header from "../components/Header";

type WorkspaceMode = "note" | "draw";
type Tool = "pen" | "eraser";
type Point = { x: number; y: number };
type Stroke = { points: Point[]; color: string; width: number; erase?: boolean };
type SavedWorkspace = { note: string; strokes: Stroke[] };

const STORAGE_KEY = "courtline-everyday-workspace-v1";
const colors = ["#17211e", "#f8f5ed", "#ef4444", "#f97316", "#facc15", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7", "#ec4899"];

function readWorkspace(): SavedWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { note: "", strokes: [] };
    const value = JSON.parse(raw) as Partial<SavedWorkspace>;
    return {
      note: typeof value.note === "string" ? value.note : "",
      strokes: Array.isArray(value.strokes) ? value.strokes : [],
    };
  } catch {
    return { note: "", strokes: [] };
  }
}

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<Stroke | null>(null);
  const strokesRef = useRef<Stroke[]>([]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const saved = readWorkspace();
      setNote(saved.note);
      setStrokes(saved.strokes);
      strokesRef.current = saved.strokes;
      setSaveState("saved");
      setWorkspaceReady(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!workspaceReady) return;
    const timeout = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ note, strokes } satisfies SavedWorkspace));
        setSaveState("saved");
      } catch {
        setSaveState("saving");
      }
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [note, strokes, workspaceReady]);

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

  function saveNow() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ note, strokes } satisfies SavedWorkspace));
      setSaveState("saved");
    } catch {
      setSaveState("saving");
    }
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
      <main className="workspace-main">
        <section className="workspace-shell" aria-label="Workspace catatan dan gambar">
          <header className="workspace-toolbar">
            <div className="workspace-heading">
              <span className="workspace-eyebrow">RUANG KERJA HARIAN</span>
              <h1>Catatan &amp; gambar</h1>
            </div>
            <div className="workspace-actions">
              <span className={`workspace-save-state ${saveState}`} role="status">
                <i />{saveState === "saving" ? "Menyimpan..." : saveState === "loading" ? "Memuat..." : "Tersimpan"}
              </span>
              <button type="button" className="workspace-save-button" onClick={saveNow}>Simpan</button>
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
            <span className="workspace-hint">Autosimpan di perangkat ini</span>
          </div>

          {mode === "note" ? (
            <section className="note-workspace" aria-label="Editor catatan">
              <label className="sr-only" htmlFor="everyday-note">Isi catatan</label>
              <textarea
                id="everyday-note"
                value={note}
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
                  onPointerDown={startStroke}
                  onPointerMove={continueStroke}
                  onPointerUp={finishStroke}
                  onPointerCancel={finishStroke}
                  onLostPointerCapture={finishStroke}
                />
              </div>
              <footer className="draw-footer">Gambar dengan mouse, stylus, atau sentuhan. Perubahan tersimpan otomatis.</footer>
            </section>
          )}
        </section>
      </main>
    </div>
  );
}