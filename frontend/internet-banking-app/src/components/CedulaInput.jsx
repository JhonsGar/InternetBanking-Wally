function maskCedula(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 10) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 10)}-${digits.slice(10)}`;
}

export default function CedulaInput({ value, onChange, className = '', ...props }) {
  const handleChange = (event) => {
    const formatted = maskCedula(event.target.value);
    onChange?.({ target: { value: formatted } });
  };

  return (
    <input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      maxLength={13}
      placeholder="000-0000000-0"
      value={maskCedula(value)}
      onChange={handleChange}
      className={className}
      aria-label="Cédula de Identidad"
    />
  );
}
