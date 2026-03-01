export default function ChanakyaAvatar({ size = 36, className = '' }) {
  return (
    <div
      className={`grid place-items-center rounded-full bg-accent text-white font-semibold shadow-sm ${className}`}
      style={{ width: size, height: size }}
      aria-label="Chanakya avatar"
    >
      C
    </div>
  );
}
