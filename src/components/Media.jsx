// photos and videos: a field to add them, a grid of small previews, and a viewer over the whole screen
import { Camera, ChevronLeft, ChevronRight, ImageOff, ImagePlus, Play, Video, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addMedia, dropUnsaved, loadMedia, mediaByIds, mediaOf } from "../lib/media";
import { isTopDialog, registerDialog } from "../lib/native";
import { ErrorNote } from "./ui";

// the address of a stored file while it is on the screen
function useFile(row) {
  const [state, setState] = useState({});
  useEffect(() => {
    if (!row) return;
    let url = null;
    let gone = false;
    loadMedia(row).then(
      (blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setState({ row, url });
      },
      (error) => !gone && setState({ row, error }),
    );
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [row]);
  // never the file of the item before
  return state.row === row ? state : {};
}

function Preview({ row }) {
  // pictures from older versions have no small preview
  const { url } = useFile(row.kind === "image" && !row.thumb ? row : null);
  const src = row.thumb ?? url;
  return (
    <>
      {src ? <img src={src} alt="" loading="lazy" className="size-full object-cover" /> : <span className="block size-full bg-white/5" />}
      {row.kind === "video" && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-black/60 p-2.5 text-white">
            <Play size={18} fill="currentColor" />
          </span>
        </span>
      )}
    </>
  );
}

const labelOf = (row, i, all) => `${row.kind === "video" ? "Video" : "Photo"} ${i + 1} of ${all.length}`;

function Grid({ rows, onRemove }) {
  const [open, setOpen] = useState(null);
  return (
    <>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {rows.map((row, i) => (
          <li key={row.id} className="relative aspect-square overflow-hidden rounded-xl">
            <button type="button" aria-label={labelOf(row, i, rows)} onClick={() => setOpen(i)} className="block size-full">
              <Preview row={row} />
            </button>
            {onRemove && (
              <button
                type="button"
                aria-label={`Remove ${labelOf(row, i, rows).toLowerCase()}`}
                onClick={() => onRemove(row)}
                className="absolute right-0 top-0 flex size-11 items-start justify-end p-1.5"
              >
                <span className="rounded-full bg-black/70 p-1 text-white">
                  <X size={14} />
                </span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {open !== null && rows[open] && <Viewer rows={rows} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

function Viewer({ rows, index, onIndex, onClose }) {
  const row = rows[index];
  const { url, error } = useFile(row);
  const [broken, setBroken] = useState(null);
  const start = useRef(null);
  const go = (step) => rows[index + step] && onIndex(index + step);
  const latest = useRef({});
  latest.current = { go, onClose };

  useEffect(() => {
    const close = () => latest.current.onClose();
    const unregister = registerDialog(close);
    const onKey = (e) => {
      if (!isTopDialog(close)) return;
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        close();
      }
      if (e.key === "ArrowLeft") latest.current.go(-1);
      if (e.key === "ArrowRight") latest.current.go(1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      unregister();
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  const swipe = (e) => {
    const from = start.current;
    start.current = null;
    if (from !== null && Math.abs(e.clientX - from) > 50) go(e.clientX < from ? 1 : -1);
  };
  const round = "flex size-11 items-center justify-center rounded-full bg-white/10 text-white disabled:opacity-30";

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={labelOf(row, index, rows)} className="fixed inset-0 z-[60] flex flex-col bg-black pb-[var(--safe-bottom)] pt-[var(--safe-top)]">
      <div className="flex items-center justify-between p-3 text-sm text-white">
        <span className="num px-2">
          {index + 1} / {rows.length}
        </span>
        <button type="button" aria-label="Close" onClick={onClose} className={round}>
          <X size={20} />
        </button>
      </div>
      <div
        className="flex min-h-0 flex-1 items-center justify-center [touch-action:pan-y]"
        onPointerDown={(e) => (start.current = e.target.tagName === "VIDEO" ? null : e.clientX)}
        onPointerUp={swipe}
        onPointerCancel={() => (start.current = null)}
      >
        {error || broken === row ? (
          <p className="flex flex-col items-center gap-3 p-6 text-center text-sm text-white/70">
            <ImageOff size={28} />
            {error?.message ?? `This phone cannot show this ${row.kind === "video" ? "video" : "photo"}`}
          </p>
        ) : (
          url &&
          (row.kind === "video" ? (
            <video key={url} src={url} controls autoPlay playsInline onError={() => setBroken(row)} className="max-h-full max-w-full" />
          ) : (
            <img src={url} alt={labelOf(row, index, rows)} draggable={false} onError={() => setBroken(row)} className="max-h-full max-w-full select-none object-contain" />
          ))
        )}
      </div>
      {rows.length > 1 && (
        <div className="flex justify-center gap-6 p-3">
          <button type="button" aria-label="Previous" disabled={index === 0} onClick={() => go(-1)} className={round}>
            <ChevronLeft size={22} />
          </button>
          <button type="button" aria-label="Next" disabled={index === rows.length - 1} onClick={() => go(1)} className={round}>
            <ChevronRight size={22} />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}

// everything saved with a workout or exercise; version: changes when it was saved again
export function MediaGrid({ owner, version }) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    let gone = false;
    mediaOf(owner).then((found) => !gone && setRows(found), () => {});
    return () => {
      gone = true;
    };
  }, [owner, version]);
  return rows.length > 0 && <Grid rows={rows} />;
}

function Pick({ icon: Icon, onFiles, disabled, children, ...props }) {
  return (
    <label className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/5 px-4 text-sm ${disabled ? "opacity-50" : "cursor-pointer hover:bg-white/10"}`}>
      <Icon size={16} /> {children}
      <input
        type="file"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const files = [...e.target.files];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
        {...props}
      />
    </label>
  );
}

// ids: the chosen files, undefined until something changes; owner: what they are saved with already
export default function MediaField({ owner, ids, onChange, onBusy }) {
  const [rows, setRows] = useState([]);
  const [step, setStep] = useState(null);
  const [error, setError] = useState(null);
  const list = useRef([]);
  const here = useRef(true);

  const update = (next, tell = true) => {
    list.current = next;
    setRows(next);
    if (tell) onChange(next.map((r) => r.id));
  };

  useEffect(() => {
    here.current = true;
    (ids ? mediaByIds(ids) : owner ? mediaOf(owner) : Promise.resolve([])).then((found) => here.current && update(found, false), setError);
    return () => {
      here.current = false;
    };
    // only at the start, later changes come from here
  }, []);

  const add = async (files) => {
    setError(null);
    onBusy?.(true);
    const failed = [];
    for (const [i, file] of files.entries()) {
      setStep(files.length > 1 ? `Adding ${i + 1} of ${files.length}` : "Adding");
      try {
        const row = await addMedia(file);
        if (!here.current) return dropUnsaved([row.id]);
        update([...list.current, row]);
      } catch (err) {
        failed.push(err.message);
      }
    }
    setStep(null);
    onBusy?.(false);
    if (failed.length) setError(new Error(files.length > 1 ? `${failed.length} of ${files.length} could not be added. ${failed[0]}` : failed[0]));
  };

  const remove = (row) => {
    update(list.current.filter((r) => r.id !== row.id));
    // files saved earlier are only removed when the form is saved
    dropUnsaved([row.id]).catch(() => {});
  };

  return (
    <div>
      <div className="mb-1.5 text-xs text-muted">Photos and videos (optional)</div>
      {rows.length > 0 && (
        <div className="mb-2">
          <Grid rows={rows} onRemove={remove} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Pick icon={ImagePlus} onFiles={add} disabled={Boolean(step)} accept="image/*,video/*" multiple>
          Gallery
        </Pick>
        <Pick icon={Camera} onFiles={add} disabled={Boolean(step)} accept="image/*" capture="environment">
          Photo
        </Pick>
        <Pick icon={Video} onFiles={add} disabled={Boolean(step)} accept="video/*" capture="environment">
          Video
        </Pick>
      </div>
      {step && (
        <p role="status" className="num mt-2 text-sm text-muted">
          {step}...
        </p>
      )}
      <div className="mt-2 empty:hidden">
        <ErrorNote error={error} />
      </div>
    </div>
  );
}
