"use client";

import * as React from "react";
import {
  PenTool,
  Highlighter,
  ArrowUpRight,
  Square,
  Circle,
  StickyNote,
  Eraser,
  Undo2,
  Trash2,
  Download,
  Grid,
  X,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhiteboardElement, WhiteboardTool, WhiteboardPoint } from "@/types";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface MeetingWhiteboardProps {
  roomId: string;
  meetingTitle: string;
  elements: WhiteboardElement[];
  currentUserId: string;
  currentUserName: string;
  lastAuthorNotice?: string | null;
  onAddElement: (element: WhiteboardElement) => void;
  onUndo: () => void;
  onClear: () => void;
  onClose: () => void;
}

const INK_SWATCHES = [
  { hex: "#2A2523", label: "Espresso" },
  { hex: "#2E6254", label: "Eucalyptus" },
  { hex: "#C76D63", label: "Dusty Clay" },
  { hex: "#B88A3E", label: "Ochre" },
  { hex: "#2B5E72", label: "Petrol" },
  { hex: "#756861", label: "Taupe" },
];

const STROKE_SIZES = [
  { id: "sm", label: "S", value: 2.5 },
  { id: "md", label: "M", value: 4.5 },
  { id: "lg", label: "L", value: 8.5 },
];

const BOARD_PAPER_BG = "#FCFBF8";

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: WhiteboardElement,
  width: number,
  height: number
) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const scaleFactor = Math.max(0.75, Math.min(2, width / 1100));
  const sw = Math.max(1.5, el.strokeWidth * scaleFactor);

  if (el.type === "pen" || el.type === "highlighter" || el.type === "eraser") {
    const pts = el.points || [];
    if (pts.length === 0) {
      ctx.restore();
      return;
    }
    ctx.strokeStyle = el.type === "eraser" ? BOARD_PAPER_BG : el.color;
    ctx.lineWidth = el.type === "highlighter" ? sw * 3.8 : el.type === "eraser" ? sw * 4.2 : sw;
    ctx.globalAlpha = el.type === "highlighter" ? 0.28 : 1;

    ctx.beginPath();
    ctx.moveTo(pts[0].x * width, pts[0].y * height);
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x * width + 0.5, pts[0].y * height + 0.5);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = ((pts[i].x + pts[i + 1].x) / 2) * width;
        const midY = ((pts[i].y + pts[i + 1].y) / 2) * height;
        ctx.quadraticCurveTo(pts[i].x * width, pts[i].y * height, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x * width, last.y * height);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const x1 = (el.x ?? 0) * width;
  const y1 = (el.y ?? 0) * height;
  const x2 = (el.x2 ?? el.x ?? 0) * width;
  const y2 = (el.y2 ?? el.y ?? 0) * height;

  ctx.strokeStyle = el.color;
  ctx.fillStyle = el.color;
  ctx.lineWidth = sw;

  if (el.type === "line" || el.type === "arrow") {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (el.type === "arrow") {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = Math.max(11, sw * 3.2);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - headLen * Math.cos(angle - Math.PI / 6),
        y2 - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - headLen * Math.cos(angle + Math.PI / 6),
        y2 - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.stroke();
    }
  } else if (el.type === "rect") {
    const rx = Math.min(x1, x2);
    const ry = Math.min(y1, y2);
    const rw = Math.abs(x2 - x1);
    const rh = Math.abs(y2 - y1);
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 10);
    ctx.fillStyle = `${el.color}14`;
    ctx.fill();
    ctx.stroke();
  } else if (el.type === "ellipse") {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rx = Math.abs(x2 - x1) / 2;
    const ry = Math.abs(y2 - y1) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    ctx.fillStyle = `${el.color}14`;
    ctx.fill();
    ctx.stroke();
  } else if (el.type === "note" && el.text) {
    const padX = 14;
    const padY = 10;
    const fontSize = Math.round(15 * scaleFactor);
    ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    const lines = el.text.split("\n");
    const maxLineW = Math.max(
      110,
      ...lines.map((line) => ctx.measureText(line).width)
    );
    const boxW = maxLineW + padX * 2;
    const lineH = Math.round(fontSize * 1.45);
    const boxH = lines.length * lineH + padY * 2 + 14;

    // Soft ceramic sticky note box
    ctx.shadowColor = "rgba(53, 43, 39, 0.12)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#F5F1EB";
    ctx.strokeStyle = el.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x1, y1, boxW, boxH, 12);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.stroke();

    // Top color accent strip
    ctx.fillStyle = el.color;
    ctx.beginPath();
    ctx.roundRect(x1, y1, boxW, 5, [12, 12, 0, 0]);
    ctx.fill();

    // Note text
    ctx.fillStyle = "#2A2523";
    ctx.textBaseline = "top";
    lines.forEach((line, idx) => {
      ctx.fillText(line, x1 + padX, y1 + padY + 6 + idx * lineH);
    });

    // Small author tag
    ctx.font = `500 ${Math.max(10, Math.round(10.5 * scaleFactor))}px ui-monospace, monospace`;
    ctx.fillStyle = "#756861";
    ctx.fillText(el.authorName || "", x1 + padX, y1 + boxH - 15);
  }

  ctx.restore();
}

export function MeetingWhiteboard({
  roomId,
  meetingTitle,
  elements,
  currentUserId,
  currentUserName,
  lastAuthorNotice,
  onAddElement,
  onUndo,
  onClear,
  onClose,
}: MeetingWhiteboardProps) {
  const { isVietnamese } = useLanguage();
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const [tool, setTool] = React.useState<WhiteboardTool>("pen");
  const [color, setColor] = React.useState<string>("#2E6254");
  const [strokeWidth, setStrokeWidth] = React.useState<number>(4.5);
  const [showGrid, setShowGrid] = React.useState<boolean>(true);

  const [draftElement, setDraftElement] = React.useState<WhiteboardElement | null>(null);
  const draftRef = React.useRef<WhiteboardElement | null>(null);
  const isDrawingRef = React.useRef(false);

  // Sticky Note / Text box placement state
  const [pendingNote, setPendingNote] = React.useState<{ x: number; y: number; text: string } | null>(null);

  const [canvasSize, setCanvasSize] = React.useState({ width: 960, height: 560 });

  // Measure container cleanly for crisp HiDPI rendering
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-render canvas whenever elements, draft, grid, or size changes
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvasSize.width * dpr;
    canvas.height = canvasSize.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fill warm porcelain paper base
    ctx.fillStyle = BOARD_PAPER_BG;
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    // Optional subtle architectural dot grid
    if (showGrid) {
      ctx.fillStyle = "rgba(117, 104, 97, 0.22)";
      const gap = 24;
      for (let gx = gap; gx < canvasSize.width; gx += gap) {
        for (let gy = gap; gy < canvasSize.height; gy += gap) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }
    }

    for (const el of elements) {
      drawElement(ctx, el, canvasSize.width, canvasSize.height);
    }
    if (draftElement) {
      drawElement(ctx, draftElement, canvasSize.width, canvasSize.height);
    }
  }, [elements, draftElement, showGrid, canvasSize]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): WhiteboardPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const pt = getNormalizedPoint(e);

    if (tool === "note") {
      setPendingNote({ x: pt.x, y: pt.y, text: "" });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    const newEl: WhiteboardElement = {
      id: `wb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: tool,
      color,
      strokeWidth,
      points: tool === "pen" || tool === "highlighter" || tool === "eraser" ? [pt] : undefined,
      x: pt.x,
      y: pt.y,
      x2: pt.x,
      y2: pt.y,
      authorId: currentUserId,
      authorName: currentUserName,
      createdAt: Date.now(),
    };
    draftRef.current = newEl;
    setDraftElement(newEl);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !draftRef.current) return;
    const pt = getNormalizedPoint(e);
    const current = draftRef.current;

    let updated: WhiteboardElement;
    if (current.type === "pen" || current.type === "highlighter" || current.type === "eraser") {
      const prevPts = current.points || [];
      const last = prevPts[prevPts.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.002) {
        return;
      }
      updated = { ...current, points: [...prevPts, pt] };
    } else {
      updated = { ...current, x2: pt.x, y2: pt.y };
    }

    draftRef.current = updated;
    setDraftElement(updated);
  };

  const finishDrawing = () => {
    if (!isDrawingRef.current || !draftRef.current) return;
    isDrawingRef.current = false;
    const committed = draftRef.current;
    draftRef.current = null;
    setDraftElement(null);
    onAddElement(committed);
  };

  const handleCommitNote = () => {
    if (!pendingNote) return;
    const trimmed = pendingNote.text.trim();
    if (trimmed) {
      onAddElement({
        id: `wb-note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "note",
        color,
        strokeWidth: 2,
        x: pendingNote.x,
        y: pendingNote.y,
        text: trimmed,
        authorId: currentUserId,
        authorName: currentUserName,
        createdAt: Date.now(),
      });
    }
    setPendingNote(null);
  };

  // High-resolution PNG export with clean meeting metadata footer
  const handleExportPng = () => {
    const exportCanvas = document.createElement("canvas");
    const exportW = 1920;
    const exportH = 1080;
    exportCanvas.width = exportW;
    exportCanvas.height = exportH;
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = BOARD_PAPER_BG;
    ctx.fillRect(0, 0, exportW, exportH);

    if (showGrid) {
      ctx.fillStyle = "rgba(117, 104, 97, 0.18)";
      for (let gx = 32; gx < exportW; gx += 32) {
        for (let gy = 32; gy < exportH; gy += 32) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }
    }

    for (const el of elements) {
      drawElement(ctx, el, exportW, exportH);
    }

    // Subtle export footer
    ctx.fillStyle = "#756861";
    ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      `MeetSpace Whiteboard · ${meetingTitle} (${roomId}) · ${new Date().toLocaleString("vi-VN")}`,
      36,
      exportH - 28
    );

    const link = document.createElement("a");
    link.download = `meetspace-whiteboard-${roomId}-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toolItems: {
    id: WhiteboardTool;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
  }[] = [
    { id: "pen", icon: PenTool, label: isVietnamese ? "Bút vẽ" : "Pen" },
    { id: "highlighter", icon: Highlighter, label: isVietnamese ? "Bút đánh dấu" : "Highlighter" },
    { id: "arrow", icon: ArrowUpRight, label: isVietnamese ? "Mũi tên" : "Arrow" },
    { id: "rect", icon: Square, label: isVietnamese ? "Hình chữ nhật" : "Rectangle" },
    { id: "ellipse", icon: Circle, label: isVietnamese ? "Hình tròn" : "Ellipse" },
    { id: "note", icon: StickyNote, label: isVietnamese ? "Ghi chú" : "Sticky note" },
    { id: "eraser", icon: Eraser, label: isVietnamese ? "Tẩy" : "Eraser" },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 p-3 sm:p-4 bg-canvas">
      {/* Top Collaborative Whiteboard Toolbar */}
      <div className="mb-3 rounded-2xl bg-paper border border-line px-3 py-2 flex flex-wrap items-center justify-between gap-2.5 text-ink shadow-xs">
        {/* Left: Tools */}
        <div className="flex items-center gap-1 flex-wrap">
          {toolItems.map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTool(item.id);
                  setPendingNote(null);
                }}
                title={item.label}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer",
                  active
                    ? "bg-accent text-accent-ink font-semibold shadow-xs"
                    : "text-ink-soft hover:text-ink hover:bg-paper-deep"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Center: Ceramic Ink Colors & Stroke Sizes */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-paper-deep/80 border border-line">
            {INK_SWATCHES.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => setColor(swatch.hex)}
                title={swatch.label}
                className={cn(
                  "w-5 h-5 rounded-full border-2 transition-transform cursor-pointer",
                  color === swatch.hex
                    ? "border-ink scale-115"
                    : "border-paper hover:scale-105"
                )}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1 bg-paper-deep/80 border border-line p-1 rounded-xl">
            {STROKE_SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStrokeWidth(s.value)}
                className={cn(
                  "px-2 py-0.5 rounded-lg font-mono text-[11px] font-semibold cursor-pointer transition-colors",
                  strokeWidth === s.value
                    ? "bg-paper text-ink shadow-xs"
                    : "text-ink-soft hover:text-ink"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Actions (Grid, Undo, Clear, Export PNG, Close) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            title={isVietnamese ? "Bật/tắt lưới chấm" : "Toggle dot grid"}
            className={cn(
              "p-2 rounded-xl border text-xs transition-colors cursor-pointer",
              showGrid
                ? "bg-accent-soft border-accent/30 text-accent"
                : "bg-paper-deep/70 border-line text-ink-soft hover:text-ink"
            )}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onUndo}
            title={isVietnamese ? "Hoàn tác nét gần nhất" : "Undo last stroke"}
            className="p-2 rounded-xl bg-paper-deep/70 hover:bg-paper-deep border border-line text-ink-soft hover:text-ink transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onClear}
            title={isVietnamese ? "Xóa toàn bộ bảng" : "Clear board"}
            className="p-2 rounded-xl bg-paper-deep/70 hover:bg-coral-soft border border-line text-ink-soft hover:text-coral transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <Button
            type="button"
            size="sm"
            variant="accent"
            onClick={handleExportPng}
            className="h-8 px-3 text-xs gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isVietnamese ? "Xuất PNG" : "Export PNG"}
            </span>
          </Button>

          <button
            type="button"
            onClick={onClose}
            title={isVietnamese ? "Quay lại lưới camera" : "Back to video grid"}
            className="p-2 rounded-xl bg-paper-deep/70 hover:bg-paper-deep border border-line text-ink-soft hover:text-ink transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Interactive Paper Canvas */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-0 w-full rounded-2xl overflow-hidden border border-line shadow-sm"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrawing}
          onPointerCancel={finishDrawing}
          className={cn(
            "w-full h-full block touch-none",
            tool === "note" ? "cursor-text" : "cursor-crosshair"
          )}
        />

        {/* Floating Live Collaborator Status Badge */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#352B27]/90 text-[#FCFBF8] text-[11px] font-medium shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#73B39F] animate-pulse" />
            <span>
              {lastAuthorNotice ||
                (isVietnamese
                  ? `Bảng trắng cộng tác · ${elements.length} nét vẽ`
                  : `Collaborative whiteboard · ${elements.length} items`)}
            </span>
          </span>
        </div>

        {/* Inline Sticky Note Editor Popover */}
        {pendingNote && (
          <div
            style={{
              left: `${Math.min(72, Math.max(4, pendingNote.x * 100))}%`,
              top: `${Math.min(72, Math.max(6, pendingNote.y * 100))}%`,
            }}
            className="absolute z-30 w-60 rounded-xl bg-[#F5F1EB] border-2 shadow-xl p-2.5 text-[#352B27]"
          >
            <textarea
              autoFocus
              rows={3}
              value={pendingNote.text}
              onChange={(e) => setPendingNote({ ...pendingNote, text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleCommitNote();
                } else if (e.key === "Escape") {
                  setPendingNote(null);
                }
              }}
              placeholder={isVietnamese ? "Nhập ghi chú... (Enter để dán)" : "Type note... (Enter to post)"}
              className="w-full resize-none bg-transparent text-xs font-medium text-[#2A2523] placeholder:text-[#756861] focus:outline-none"
            />
            <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-[#DED4C7]">
              <button
                type="button"
                onClick={() => setPendingNote(null)}
                className="px-2 py-1 rounded-md text-[11px] text-[#756861] hover:bg-[#EAE2D7] cursor-pointer"
              >
                {isVietnamese ? "Hủy" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleCommitNote}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#2E6254] text-white hover:bg-[#245044] cursor-pointer"
              >
                <Check className="w-3 h-3" />
                <span>{isVietnamese ? "Dán ghi chú" : "Post"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
