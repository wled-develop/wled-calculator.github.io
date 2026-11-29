import { useId, useState } from 'react';

/** Number input that accepts "," and "." and only reports valid values; invalid text stays visible. */
export function NumberField(props: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  integer?: boolean;
  help?: React.ReactNode;
  invalidText: string;
  testId?: string;
}) {
  const id = useId();
  const [text, setText] = useState(String(props.value));
  const parsed = Number(text.replace(',', '.'));
  const valid =
    text.trim() !== '' &&
    Number.isFinite(parsed) &&
    parsed >= props.min &&
    parsed <= props.max &&
    (!props.integer || Number.isInteger(parsed));
  // follow outside changes (example links, type switch) without fighting the user's typing
  const [seen, setSeen] = useState(props.value);
  if (seen !== props.value) {
    setSeen(props.value);
    if (Number(text.replace(',', '.')) !== props.value) setText(String(props.value));
  }
  return (
    <div>
      <label htmlFor={id} className="form-label fw-semibold mb-1">
        {props.label}
      </label>
      <div className="input-group">
        <input
          id={id}
          className={`form-control${valid ? '' : ' is-invalid'}`}
          inputMode={props.integer ? 'numeric' : 'decimal'}
          value={text}
          data-testid={props.testId}
          aria-describedby={props.help ? `${id}-help` : undefined}
          aria-invalid={!valid}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value.replace(',', '.'));
            if (
              e.target.value.trim() !== '' &&
              Number.isFinite(n) &&
              n >= props.min &&
              n <= props.max &&
              (!props.integer || Number.isInteger(n))
            )
              props.onChange(n);
          }}
        />
        {props.unit && <span className="input-group-text">{props.unit}</span>}
        {!valid && <div className="invalid-feedback">{props.invalidText}</div>}
      </div>
      {props.help && (
        <div id={`${id}-help`} className="form-text">
          {props.help}
        </div>
      )}
    </div>
  );
}

/** Row of toggle buttons for a small set of choices (segmented control). */
export function Segmented<T extends string | number>(props: {
  label: string;
  value: T;
  options: { value: T; label: React.ReactNode; disabled?: boolean }[];
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <div id={id} className={props.hideLabel ? 'visually-hidden' : 'form-label fw-semibold mb-1'}>
        {props.label}
      </div>
      <div className="d-flex flex-wrap gap-1" role="group" aria-labelledby={id}>
        {props.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className={`btn ${props.value === o.value ? 'btn-primary' : 'btn-outline-secondary'}`}
            aria-pressed={props.value === o.value}
            disabled={o.disabled}
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
