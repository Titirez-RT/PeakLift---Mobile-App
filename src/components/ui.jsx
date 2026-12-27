// shared building blocks: cards, buttons, inputs, states
import { LoaderCircle, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { isTopDialog, registerDialog } from "../lib/native";

export function Card({ className = "", children, ...props }) {
  return (
    <section className={`card p-5 ${className}`} {...props}>
      {children}
    </section>
  );
}

export function CardHeader({ title, action }) {
  return (
    <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {action}
    </div>
  );
}

export function Stat({ label, value, unit, className = "" }) {
  return (
    <div className={className}>
      <div className="text-xs text-muted">{label}</div>
      <div className="num mt-1 text-xl font-semibold text-ink">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-muted">{unit}</span>}
      </div>
    </div>
  );
}

const VARIANTS = {
  primary: "bg-accent text-accent-ink hover:brightness-110 font-semibold",
  ghost: "bg-white/5 text-ink hover:bg-white/10",
  danger: "bg-danger/10 text-danger hover:bg-danger/20",
  subtle: "text-muted hover:text-ink hover:bg-white/5",
};

export function Button({ variant = "ghost", icon: Icon, loading, className = "", children, ...props }) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
      disabled={loading || props.disabled}
    >
      {loading ? <LoaderCircle size={16} className="animate-spin" /> : Icon && <Icon size={16} />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, active, className = "", ...props }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex size-11 items-center justify-center rounded-xl transition disabled:opacity-30 ${
        active ? "bg-accent/15 text-accent" : "text-muted hover:bg-white/5 hover:text-ink"
      } ${className}`}
      {...props}
    >
      <Icon size={18} />
    </button>
  );
}

const fieldClass =
  "w-full min-w-0 min-h-11 rounded-xl bg-white/[0.06] px-3 text-sm text-ink placeholder:text-muted/60 outline-none transition focus:ring-2 focus:ring-accent/40";

export function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-xs text-muted">{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-xs text-muted/70">{hint}</span>}
    </label>
  );
}

export const Input = ({ className = "", ...props }) => <input className={`${fieldClass} ${className}`} {...props} />;

export const Select = ({ className = "", children, ...props }) => (
  <select className={`${fieldClass} ${className}`} {...props}>
    {children}
  </select>
);

export const TextArea = ({ className = "", ...props }) => (
  <textarea className={`${fieldClass} py-2.5 ${className}`} rows={3} {...props} />
);

export function Spinner({ className = "" }) {
  return (
    <div className={`flex items-center justify-center py-10 text-muted ${className}`}>
      <LoaderCircle className="animate-spin" size={22} />
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      {Icon && <Icon size={28} className="text-muted/60" />}
      <div className="text-sm font-medium text-ink">{title}</div>
      {children && <div className="max-w-xs text-xs text-muted">{children}</div>}
    </div>
  );
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return (
    <div className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
      {error.message ?? String(error)}
    </div>
  );
}

// small dialog in the middle, or with "full" the whole screen on a phone (for longer forms)
export function Modal({ title, onClose, children, full }) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const closeThis = () => close.current();
    const unregister = registerDialog(closeThis);
    const onKey = (e) => e.key === "Escape" && isTopDialog(closeThis) && closeThis();
    const overflow = document.body.style.overflow;
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      unregister();
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, []);

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm ${full ? "sm:p-6" : "p-6"}`}
      onClick={full ? undefined : onClose}
    >
      <div
        className={`card w-full overflow-y-auto overscroll-contain px-5 pb-5 ${
          full
            ? "max-w-2xl max-sm:h-full max-sm:rounded-none max-sm:pb-[calc(1.25rem+var(--safe-bottom))] max-sm:pt-[var(--safe-top)] sm:max-h-[90dvh]"
            : "max-h-[85dvh] max-w-lg"
        }`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sticky top-0 z-10 -mx-5 mb-2 flex items-center justify-between bg-card px-5 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <IconButton icon={X} label="Close" type="button" className="-mr-3" onClick={onClose} />
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Confirm({ title, action, onClose, onConfirm, children }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="break-words text-sm text-muted">{children}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="subtle" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {action}
        </Button>
      </div>
    </Modal>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
