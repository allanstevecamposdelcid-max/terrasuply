"use client";

import { useDropdown } from "./useDropdown";

/**
 * Campo de texto libre con sugerencias (proveedores, clientes…).
 * Desplegable propio en vez de <datalist>, que no funciona en Safari/iPhone.
 */
export default function Combobox<T>({
  value,
  onChange,
  options,
  getKey,
  getLabel,
  renderOption,
  onSelect,
  placeholder,
  icon,
  minChars = 0,
  maxResults = 8,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  options: T[];
  getKey: (o: T) => string;
  getLabel: (o: T) => string;
  renderOption?: (o: T) => React.ReactNode;
  onSelect?: (o: T) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  minChars?: number;
  maxResults?: number;
  autoFocus?: boolean;
}) {
  const q = value.trim().toLowerCase();
  const filtered =
    q.length < minChars
      ? []
      : options
          .filter((o) => {
            const label = getLabel(o).toLowerCase();
            return (!q || label.includes(q)) && label !== q;
          })
          .slice(0, maxResults);

  const dd = useDropdown(filtered, (o) => {
    onChange(getLabel(o));
    onSelect?.(o);
  });

  return (
    <div {...dd.rootProps} className="relative scroll-mt-20">
      <div className={icon ? "input-group" : ""}>
        {icon && <span className="text-muted shrink-0">{icon}</span>}
        <input
          className={icon ? "input-bare w-full" : "w-full"}
          placeholder={placeholder}
          value={value}
          autoComplete="off"
          autoFocus={autoFocus}
          onChange={(e) => {
            onChange(e.target.value);
            dd.onType();
          }}
          {...dd.inputProps}
        />
      </div>

      {dd.open && filtered.length > 0 && (
        <div className="dropdown-panel absolute z-30 left-0 right-0 mt-1.5 max-h-56" role="listbox">
          {filtered.map((o, idx) => (
            <button
              key={getKey(o)}
              type="button"
              role="option"
              aria-selected={idx === dd.active}
              className="dropdown-item"
              {...dd.optionProps(idx)}
            >
              {renderOption ? renderOption(o) : getLabel(o)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
