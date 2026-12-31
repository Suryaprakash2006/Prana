import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Accessible password input with show/hide toggle.
 * Accepts standard input props plus `label` and `error`.
 */
export default function PasswordInput({
  id,
  label,
  name,
  value,
  onChange,
  required = true,
  error,
  placeholder,
  autoComplete = 'new-password'
}) {
  const [show, setShow] = useState(false);

  return (
    <div className="min-w-0">
      {label && (
        <label className="label" htmlFor={id}>
          {label}{required ? ' *' : ''}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? 'text' : 'password'}
          className="input pr-11"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-ink-subtle hover:text-prana-900 hover:bg-prana-50 focus-outline transition-colors"
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-rose-700" role="alert">{error}</p>}
    </div>
  );
}
