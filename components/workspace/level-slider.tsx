type LevelSliderProps = {
  label: string;
  /** Whole percent. */
  value: number;
  /** Shown and announced instead of the percentage. */
  text?: string;
  onChange: (value: number) => void;
};

export function LevelSlider({ label, value, text = `${value}%`, onChange }: LevelSliderProps) {
  return (
    <label className="grid grid-cols-[80px_minmax(0,1fr)_44px] items-center gap-3.5 text-[15px]/11">
      {label}
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        aria-valuetext={text}
        className="slider"
        style={{ "--value": value / 100 } as React.CSSProperties}
        onChange={event => onChange(event.target.valueAsNumber)}
      />
      <span aria-hidden="true" className="text-right text-muted-foreground tabular-nums">{text}</span>
    </label>
  );
}
