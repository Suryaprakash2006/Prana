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
    <div>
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
          className="input pr-10"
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
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 focus:outline-none"
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
