import { Plus, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { Button } from '../ui/button';

/**
 * An editable list of short texts (learning outcomes, requirements, tags).
 * Each entry is its own labeled input with a remove button.
 */
export function StringListField({
  label,
  hint,
  values,
  onChange,
  max,
  placeholder,
  addLabel,
  error,
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (values: string[]) => void;
  max: number;
  placeholder?: string;
  addLabel: string;
  error?: string;
}) {
  const id = useId();
  // After "Add", move the cursor into the new, empty entry so people can type straight away.
  const focusNext = useRef<number | null>(null);
  useEffect(() => {
    if (focusNext.current !== null) {
      document.getElementById(`${id}-${focusNext.current}`)?.focus();
      focusNext.current = null;
    }
  }, [values.length, id]);

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-ink">{label}</legend>
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
      <ul className="space-y-2">
        {values.map((value, index) => (
          <li key={index} className="flex items-center gap-2">
            <label htmlFor={`${id}-${index}`} className="sr-only">
              {label} {index + 1}
            </label>
            <input
              id={`${id}-${index}`}
              value={value}
              placeholder={placeholder}
              onChange={(e) => onChange(values.map((v, i) => (i === index ? e.target.value : v)))}
              className="h-11 flex-1 rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
            />
            <button
              type="button"
              aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}
              className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-danger/10 hover:text-danger"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {values.length < max && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            focusNext.current = values.length;
            onChange([...values, '']);
          }}
        >
          <Plus className="size-4" aria-hidden /> {addLabel}
        </Button>
      )}
      {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
    </fieldset>
  );
}
