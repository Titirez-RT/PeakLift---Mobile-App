// one button that opens all filters, so lists start right under the search box
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Chip } from "./Choice";
import { SearchBox } from "./ExerciseList";
import { Button, Modal } from "./ui";

// sections: [{ title, options: [{ value, label, group }], value, onChange }], an empty value means no filter
// options with a group are shown under small headings, in the order they come
const grouped = (options) => [...new Set(options.map((o) => o.group))].map((name) => ({ name, options: options.filter((o) => o.group === name) }));

export default function SearchAndFilter({ text, onText, sections, count }) {
  const [open, setOpen] = useState(false);
  const active = sections.filter((s) => s.value);

  return (
    <>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <SearchBox value={text} onChange={onText} />
        </div>
        <Button icon={SlidersHorizontal} className={active.length ? "!text-accent" : ""} onClick={() => setOpen(true)}>
          Filter
        </Button>
      </div>
      {active.length > 0 && (
        <button type="button" onClick={() => active.forEach((s) => s.onChange(""))} className="flex min-h-9 items-center gap-2 text-xs">
          <span className="text-accent">{active.map((s) => s.options.find((o) => o.value === s.value)?.label).join(", ")}</span>
          <span className="text-muted underline underline-offset-2">Clear</span>
        </button>
      )}
      {open && (
        <Modal title="Filter" onClose={() => setOpen(false)} full>
          <div className="space-y-6">
            {sections.map((s) => (
              <div key={s.title}>
                <h3 className="mb-2 text-xs text-muted">{s.title}</h3>
                <div className="space-y-4">
                  {grouped(s.options).map((g) => (
                    <div key={g.name ?? ""}>
                      {g.name && <h4 className="mb-2 text-sm font-medium">{g.name}</h4>}
                      <div className="flex flex-wrap gap-2">
                        {g.options.map((o) => (
                          <Chip key={o.value} selected={s.value === o.value} onClick={() => s.onChange(s.value === o.value ? "" : o.value)}>
                            {o.label}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <Button variant="primary" className="w-full" onClick={() => setOpen(false)}>
              Show {count} exercise{count === 1 ? "" : "s"}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
