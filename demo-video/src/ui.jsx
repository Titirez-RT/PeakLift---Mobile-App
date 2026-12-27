// the app's building blocks (src/components/ui.jsx, Choice.jsx, Layout.jsx), in the same sizes
import { ChartColumn, Dumbbell, LayoutDashboard, Library, User, X } from "lucide-react";
import { C } from "./theme.js";

export const NUM = { fontVariantNumeric: "tabular-nums" };
export const STATUS = 36; // status bar of the phone

export const Row = ({ style, children }) => <div style={{ display: "flex", alignItems: "center", ...style }}>{children}</div>;
export const Label = ({ style, children }) => <div style={{ fontSize: 12, lineHeight: "16px", color: C.muted, ...style }}>{children}</div>;
export const Card = ({ style, children }) => <div style={{ background: C.card, borderRadius: 16, padding: 20, ...style }}>{children}</div>;

export const CardHeader = ({ title, side }) => (
  <Row style={{ minHeight: 32, marginBottom: 16, justifyContent: "space-between" }}>
    <span style={{ fontSize: 14, fontWeight: 600 }}>{title}</span>
    {side && <Label>{side}</Label>}
  </Row>
);

export const Field = ({ focus, style, children }) => (
  <Row style={{ height: 44, borderRadius: 12, background: C.field, padding: "0 12px", fontSize: 14, boxShadow: focus ? "0 0 0 2px rgba(0,229,255,0.4)" : "none", ...NUM, ...style }}>{children}</Row>
);

export const Choice = ({ options, value, style }) => (
  <Row style={{ gap: 4, padding: 4, borderRadius: 12, background: C.field, ...style }}>
    {options.map(([label, Icon]) => {
      const on = label === value;
      return (
        <Row key={label} style={{ flex: 1, height: 36, gap: 6, justifyContent: "center", borderRadius: 8, fontSize: 14, fontWeight: on ? 600 : 400, color: on ? C.accent : C.muted, background: on ? C.soft : "none" }}>
          {Icon && <Icon size={15} />} {label}
        </Row>
      );
    })}
  </Row>
);

export const Chip = ({ on, children }) => (
  <Row style={{ height: 36, flexShrink: 0, borderRadius: 99, padding: "0 14px", fontSize: 14, fontWeight: on ? 500 : 400, color: on ? C.accent : C.muted, background: on ? C.soft : C.field }}>{children}</Row>
);

// full screen dialog with a title that stays on top, like Modal with "full"
export const Dialog = ({ title, scroll = 0, children }) => (
  <div style={{ position: "absolute", inset: 0, background: C.card, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 20, right: 20, top: STATUS + 76 - scroll }}>{children}</div>
    <Row style={{ position: "absolute", left: 0, right: 0, top: 0, height: STATUS + 68, padding: `${STATUS}px 20px 0`, background: C.card, justifyContent: "space-between" }}>
      <span style={{ fontSize: 16, fontWeight: 600 }}>{title}</span>
      <X size={18} color={C.muted} style={{ marginRight: 1 }} />
    </Row>
  </div>
);

const LINKS = [["Home", LayoutDashboard], ["Workouts", Dumbbell], ["Exercises", Library], ["Progress", ChartColumn], ["Profile", User]];

export const Page = ({ tab, scroll = 0, children }) => (
  <div style={{ position: "absolute", inset: 0, background: C.bg, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 16, right: 16, top: STATUS + 20 - scroll }}>{children}</div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: STATUS, background: C.bg }} />
    <Row style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 80, paddingBottom: 16, background: C.card, borderTop: `1px solid ${C.line}` }}>
      {LINKS.map(([label, Icon]) => (
        <div key={label} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, fontSize: 11, color: label === tab ? C.accent : C.muted }}>
          <Icon size={20} />
          {label}
        </div>
      ))}
    </Row>
  </div>
);
