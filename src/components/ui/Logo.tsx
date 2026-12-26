export function KitchenLogo({
  size = 40,
  showText = false,
  light = false,
}: {
  size?: number;
  showText?: boolean;
  light?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="relative shrink-0 overflow-hidden rounded-xl shadow-soft ring-1 ring-black/5"
        style={{ width: size, height: size }}
      >
        <img
          src="/images/app-icon.png"
          alt="Kitchen AI Logo"
          className="h-full w-full object-cover"
        />
      </div>
      {showText && (
        <div className="leading-tight">
          <div
            className={`font-display text-lg font-bold tracking-tight ${
              light ? 'text-cream-50' : 'text-forest-800 dark:text-cream-100'
            }`}
          >
            KITCHEN <span className={light ? 'text-saffron-400' : 'text-forest-500 dark:text-saffron-400'}>AI</span>
          </div>
          <div
            className={`text-[10px] font-medium tracking-wider uppercase ${
              light ? 'text-forest-200' : 'text-forest-600/70 dark:text-forest-300/80'
            }`}
          >
            Smart Kitchen
          </div>
        </div>
      )}
    </div>
  );
}
