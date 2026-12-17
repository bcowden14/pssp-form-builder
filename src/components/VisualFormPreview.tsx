import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  PlusSquare,
  Move,
  FileText,
  FileSpreadsheet,
} from 'lucide-react';
import type { CustomFormTypeWidget, FieldOverlayBox, SavedFormRecord } from '../types/pssp';
import { base64ToUint8Array } from '../utils/parsers';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface VisualFormPreviewProps {
  record: SavedFormRecord;
  selectedWidgetId: number | null;
  onSelectWidget: (widgetId: number) => void;
  onUpdateBoxes: (boxes: FieldOverlayBox[]) => void;
  onAddFieldOnCanvas: (pageIndex: number) => void;
}

type DragMode = 'move' | 'resize';

interface DragState {
  boxIndex: number;
  mode: DragMode;
  startClientX: number;
  startClientY: number;
  origBox: FieldOverlayBox;
  containerW: number;
  containerH: number;
}

export const VisualFormPreview: React.FC<VisualFormPreviewProps> = ({
  record,
  selectedWidgetId,
  onSelectWidget,
  onUpdateBoxes,
  onAddFieldOnCanvas,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number } | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [activeBoxIndex, setActiveBoxIndex] = useState<number | null>(null);

  const isPdf = record.templateFileType === 'pdf' && Boolean(record.templateBase64);
  const isImage = Boolean(record.previewImageBase64);
  const boxes = record.fieldBoxes || [];
  const widgetMap = new Map<number, CustomFormTypeWidget>(
    record.dataJson.custom_form_type_widgets.map((w) => [w.custom_form_type_widgetsid, w])
  );
  const placementCounts = new Map<number, number>();
  for (const b of boxes) {
    placementCounts.set(b.widgetId, (placementCounts.get(b.widgetId) || 0) + 1);
  }

  // Render PDF page via pdfjs-dist whenever PDF, page, or zoom changes
  useEffect(() => {
    if (!isPdf || !record.templateBase64) return;
    let cancelled = false;

    (async () => {
      try {
        setRenderError(null);
        const bytes = base64ToUint8Array(record.templateBase64!);
        const loadingTask = pdfjsLib.getDocument({ data: bytes });
        const pdf = await loadingTask.promise;
        if (cancelled) return;
        setPageCount(pdf.numPages);
        const safePage = Math.min(currentPage, pdf.numPages - 1);
        const page = await pdf.getPage(safePage + 1);
        if (cancelled) return;

        const baseScale = 1.15 * zoom;
        const viewport = page.getViewport({ scale: baseScale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Render at HiDPI for crispness while locking CSS display size to exact viewport pixels
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(viewport.width * dpr);
        canvas.height = Math.round(viewport.height * dpr);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        setCanvasSize({ w: viewport.width, h: viewport.height });

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      } catch (err: any) {
        if (!cancelled) {
          setRenderError(err?.message || 'Could not render PDF preview.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isPdf, record.templateBase64, currentPage, zoom]);

  // Arrow-key fine nudging for the active placement box (Shift = 5x step)
  useEffect(() => {
    if (!selectedWidgetId) return;
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const targetIdx =
        activeBoxIndex !== null && boxes[activeBoxIndex]?.widgetId === selectedWidgetId
          ? activeBoxIndex
          : boxes.findIndex((b) => b.widgetId === selectedWidgetId && b.pageIndex === currentPage);
      if (targetIdx === -1) return;
      e.preventDefault();
      const step = e.shiftKey ? 0.01 : 0.002;
      const updated = boxes.map((b, i) => {
        if (i !== targetIdx) return b;
        if (e.key === 'ArrowLeft') return { ...b, x: Math.max(0, b.x - step) };
        if (e.key === 'ArrowRight') return { ...b, x: Math.min(1 - b.width, b.x + step) };
        if (e.key === 'ArrowUp') return { ...b, y: Math.max(0, b.y - step) };
        if (e.key === 'ArrowDown') return { ...b, y: Math.min(1 - b.height, b.y + step) };
        return b;
      });
      onUpdateBoxes(updated);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWidgetId, activeBoxIndex, currentPage, boxes, onUpdateBoxes]);

  // Pointer drag / resize handling for a single box placement
  useEffect(() => {
    if (!dragState) return;

    function handleMove(e: PointerEvent) {
      if (!dragState) return;
      const dx = (e.clientX - dragState.startClientX) / dragState.containerW;
      const dy = (e.clientY - dragState.startClientY) / dragState.containerH;

      const updated = boxes.map((b, i) => {
        if (i !== dragState.boxIndex) return b;
        if (dragState.mode === 'move') {
          const nx = Math.max(0, Math.min(1 - b.width, dragState.origBox.x + dx));
          const ny = Math.max(0, Math.min(1 - b.height, dragState.origBox.y + dy));
          return { ...b, x: nx, y: ny };
        } else {
          const nw = Math.max(0.015, Math.min(1 - b.x, dragState.origBox.width + dx));
          const nh = Math.max(0.015, Math.min(1 - b.y, dragState.origBox.height + dy));
          return { ...b, width: nw, height: nh };
        }
      });
      onUpdateBoxes(updated);
    }

    function handleUp() {
      setDragState(null);
    }

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragState, boxes, onUpdateBoxes]);

  function startDrag(e: React.PointerEvent, box: FieldOverlayBox, boxIndex: number, mode: DragMode) {
    e.stopPropagation();
    e.preventDefault();
    const container = overlayRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    setActiveBoxIndex(boxIndex);
    onSelectWidget(box.widgetId);
    setDragState({
      boxIndex,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origBox: { ...box },
      containerW: rect.width,
      containerH: rect.height,
    });
  }

  const pageBoxes = boxes
    .map((box, boxIndex) => ({ box, boxIndex }))
    .filter(({ box }) => box.pageIndex === currentPage);

  // Word / Excel preview fallback when no PDF/Image canvas
  if (!isPdf && !isImage) {
    const isExcel = record.templateFileType === 'xlsx' || record.templateFileType === 'xls';
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
        <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#333333]">
            {isExcel ? (
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            ) : (
              <FileText className="w-4 h-4 text-[#0A65E6]" />
            )}
            {record.templateFileName || 'Form Document Preview'}
          </div>
          <span className="text-slate-500">
            Tags auto-injected as <code className="text-[#0A65E6] font-mono">{'{1}, {2}, {3}'}</code> on export
          </span>
        </div>
        <div className="p-5 bg-slate-50/50 max-h-[680px] overflow-y-auto">
          {record.documentPreviewText ? (
            <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-2 text-sm text-[#333333] font-sans whitespace-pre-wrap leading-relaxed">
              {record.documentPreviewText}
            </div>
          ) : (
            <div className="bg-white border border-dashed border-slate-300 rounded-lg p-10 text-center text-sm text-slate-500">
              No visual document uploaded yet. Attach a PDF, scanned image, Word (.docx), or Excel (.xlsx) file above to preview and position fields.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
      {/* Canvas Toolbar */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#333333] inline-flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-[#0A65E6]" />
            Interactive Form Preview
          </span>
          <span className="text-slate-400 hidden sm:inline">
            • Drag fields to move, drag corner handle to resize
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isPdf && pageCount > 1 && (
            <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1.5 py-1">
              <button
                type="button"
                disabled={currentPage === 0}
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                className="p-0.5 text-slate-600 disabled:opacity-30"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 font-medium text-slate-700">
                {currentPage + 1} / {pageCount}
              </span>
              <button
                type="button"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setCurrentPage((p) => Math.min(pageCount - 1, p + 1))}
                className="p-0.5 text-slate-600 disabled:opacity-30"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1.5 py-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
              className="p-0.5 text-slate-600 hover:text-[#151515]"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 font-mono text-[11px] text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
              className="p-0.5 text-slate-600 hover:text-[#151515]"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAddFieldOnCanvas(currentPage)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0A65E6] hover:bg-[#0852BD] text-white font-medium rounded-lg"
          >
            <PlusSquare className="w-3.5 h-3.5" />
            Place Field
          </button>
        </div>
      </div>

      {/* Document + Interactive Field Overlays */}
      <div className="p-4 bg-slate-200/70 overflow-auto max-h-[720px] flex items-start justify-center">
        {renderError ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg text-xs">
            {renderError}
          </div>
        ) : (
          <div
            ref={overlayRef}
            className="relative inline-block shrink-0 shadow-md bg-white select-none"
            style={{
              lineHeight: 0,
              ...(isPdf && canvasSize ? { width: `${canvasSize.w}px`, height: `${canvasSize.h}px` } : {}),
            }}
          >
            {isPdf ? (
              <canvas ref={canvasRef} className="block max-w-none" />
            ) : (
              <img
                src={record.previewImageBase64!}
                alt={record.name}
                style={{ width: `${Math.round(680 * zoom)}px` }}
                className="block max-w-none pointer-events-none"
              />
            )}

            {/* Draggable / Resizable Field Boxes */}
            {pageBoxes.map(({ box, boxIndex }) => {
              const widget = widgetMap.get(box.widgetId);
              if (!widget) return null;
              const isSelected = box.widgetId === selectedWidgetId;
              const baseTag = widget.cftw_tag.includes('.')
                ? widget.cftw_tag.slice(0, widget.cftw_tag.indexOf('.'))
                : widget.cftw_tag;
              const rawTag = box.subtag ? `${baseTag}.${box.subtag}` : widget.cftw_tag;
              const displayTag = isPdf ? rawTag : `{${rawTag}}`;
              const isSmall = box.width < 0.04;
              const repeatCount = placementCounts.get(box.widgetId) || 1;

              return (
                <div
                  key={`${box.widgetId}-${boxIndex}`}
                  onPointerDown={(e) => startDrag(e, box, boxIndex, 'move')}
                  title={`${widget.label} (${displayTag})${repeatCount > 1 ? ` — shared across ${repeatCount} placements` : ''}. Drag to move`}
                  style={{
                    left: `${box.x * 100}%`,
                    top: `${box.y * 100}%`,
                    width: `${box.width * 100}%`,
                    height: `${box.height * 100}%`,
                  }}
                  className={`absolute cursor-move rounded-[3px] transition-colors flex items-center overflow-hidden ${
                    isSelected
                      ? 'bg-blue-500/25 border-2 border-[#0A65E6] ring-2 ring-[#0A65E6]/50 z-20'
                      : 'bg-[#ED591F]/18 border border-[#ED591F] hover:bg-blue-400/20 hover:border-[#0A65E6] z-10'
                  }`}
                >
                  <span
                    className={`px-1 font-mono font-bold truncate leading-none ${
                      isSmall ? 'text-[9px]' : 'text-[10px]'
                    } ${isSelected ? 'text-blue-900' : 'text-[#151515]'}`}
                  >
                    {displayTag}
                    {repeatCount > 1 ? ` ×${repeatCount}` : ''}
                    {!isSmall && box.width > 0.14 ? ` · ${widget.label}` : ''}
                  </span>

                  {/* Bottom-Right Resize Handle */}
                  <div
                    onPointerDown={(e) => startDrag(e, box, boxIndex, 'resize')}
                    title="Drag to resize"
                    className={`absolute right-0 bottom-0 w-2.5 h-2.5 cursor-nwse-resize ${
                      isSelected ? 'bg-[#0A65E6]' : 'bg-[#ED591F] hover:bg-[#0A65E6]'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
