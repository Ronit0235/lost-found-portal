/**
 * FloatingInput — defined OUTSIDE any parent component so React never
 * unmounts/remounts it between renders. This is critical for controlled
 * inputs — defining components inside parent functions causes the DOM node
 * to be destroyed on every keystroke.
 */
export default function FloatingInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  required = false,
  focused,
  onFocus,
  onBlur,
  autoComplete,
}) {
  const active = focused || value;

  return (
    <div className="relative">
      <label
        htmlFor={id}
        className={`absolute left-4 transition-all duration-200 pointer-events-none font-body z-10 ${
          active
            ? 'top-2 text-2xs text-brand-400 font-medium tracking-wide uppercase'
            : 'top-1/2 -translate-y-1/2 text-sm text-[var(--text-3)]'
        }`}
      >
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={active ? placeholder : ''}
        required={required}
        autoComplete={autoComplete}
        className={`field-input pt-6 pb-2 transition-all duration-200 ${
          focused ? 'border-brand-500 ring-2 ring-brand-500/20' : ''
        }`}
      />
    </div>
  );
}
