"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface ParsedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function extractOptions(children: React.ReactNode): ParsedOption[] {
  const options: ParsedOption[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      const fragProps = child.props as { children?: React.ReactNode };
      options.push(...extractOptions(fragProps.children));
      return;
    }
    if (child.type === "option") {
      const props = child.props as {
        value?: string | number;
        disabled?: boolean;
        children?: React.ReactNode;
      };
      const val = props.value !== undefined ? String(props.value) : "";
      const label =
        typeof props.children === "string" || typeof props.children === "number"
          ? String(props.children)
          : Array.isArray(props.children)
          ? props.children.join("")
          : val;
      options.push({ value: val, label, disabled: props.disabled });
    }
  });
  return options;
}

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, value, defaultValue, onChange, disabled, required, name, id, ...rest }, ref) => {
  const [open, setOpen] = React.useState(false);
  const [internalVal, setInternalVal] = React.useState(
    defaultValue !== undefined ? String(defaultValue) : ""
  );
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const hiddenSelectRef = React.useRef<HTMLSelectElement | null>(null);

  const options = React.useMemo(() => extractOptions(children), [children]);
  const currentValue = value !== undefined ? String(value) : internalVal;
  const selectedOption =
    options.find((opt) => opt.value === currentValue) || options[0];

  React.useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const handleSelect = (nextValue: string) => {
    if (value === undefined) {
      setInternalVal(nextValue);
    }
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextValue, name: name || "" },
        currentTarget: { value: nextValue, name: name || "" },
      } as React.ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", open && "z-50")}>
      {/* Hidden native select preserves form required/ref compatibility */}
      <select
        ref={(node) => {
          hiddenSelectRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        name={name}
        id={id}
        required={required}
        disabled={disabled}
        value={currentValue}
        onChange={(e) => handleSelect(e.target.value)}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        {...rest}
      >
        {children}
      </select>

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white/85 px-3.5 py-2 text-left text-sm text-slate-900 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-900/85 dark:text-slate-100",
          open && "border-blue-500 ring-2 ring-blue-500/25",
          className
        )}
      >
        <span className="truncate">{selectedOption?.label || "Select..."}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            open && "rotate-180 text-blue-500"
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="glass-panel absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200/80 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl dark:border-slate-700/80 dark:bg-[#0B1226]/95"
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-slate-500">No options available</div>
          ) : (
            options.map((opt, idx) => {
              const isSelected = opt.value === currentValue;
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition sm:text-sm",
                    isSelected
                      ? "bg-gradient-to-r from-blue-600/20 to-violet-600/20 text-blue-600 dark:text-blue-300"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/80",
                    opt.disabled && "cursor-not-allowed opacity-40"
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-blue-500" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
});
Select.displayName = "Select";
