type TextInputProps = {
  id: string;
  name: string;
  type?: "text" | "date" | "email";
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
};

const inputStyles =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

export default function TextInput({
  id,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  required,
}: TextInputProps) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className={inputStyles}
    />
  );
}
