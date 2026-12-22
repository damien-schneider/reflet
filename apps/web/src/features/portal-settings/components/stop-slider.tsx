"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Slider } from "@ctrl-ui/react/ui/slider";
import { Text } from "@ctrl-ui/react/ui/typography";

export interface SliderStop {
  label: string;
  value: number;
}

interface StopSliderProps {
  disabled?: boolean;
  label: string;
  max: number;
  min: number;
  onValueChange: (value: number) => void;
  /** Named values, from low to high. */
  stops: readonly SliderStop[];
  value: number;
}

/** Tall enough to hold the label, with the corners of a field. */
const TRACK_STYLE = {
  "--cui-range-track-radius": "var(--radius-md)",
  "--cui-range-track-size": "2.25rem",
};

/** Close to a named value the slider settles on it. */
const SNAP_DISTANCE = 1;

const nearestStop = (stops: readonly SliderStop[], value: number) =>
  stops.reduce<SliderStop | undefined>(
    (best, stop) =>
      best && Math.abs(best.value - value) <= Math.abs(stop.value - value)
        ? best
        : stop,
    undefined
  );

/** A size in pixels, with words for the sizes worth picking. */
export function StopSlider({
  disabled = false,
  label,
  max,
  min,
  onValueChange,
  stops,
  value,
}: StopSliderProps) {
  const nearest = nearestStop(stops, value);

  const handleDrag = (next: number) => {
    const stop = nearestStop(stops, next);
    const isMovingAway = stop?.value === value;
    onValueChange(
      stop && !isMovingAway && Math.abs(stop.value - next) <= SNAP_DISTANCE
        ? stop.value
        : next
    );
  };

  return (
    <div className="flex flex-col gap-1">
      <Slider
        disabled={disabled}
        formatValue={(pixels) => `${pixels} px`}
        label={label}
        max={max}
        min={min}
        onValueChange={handleDrag}
        style={TRACK_STYLE}
        value={value}
        variant="plain"
      />
      <div className="flex justify-between">
        {stops.map((stop) => (
          <Button
            aria-label={`${label}: ${stop.label}`}
            aria-pressed={stop.value === value}
            className="[--cui-button-padding-inline:0.25rem]"
            disabled={disabled}
            key={stop.value}
            onClick={() => onValueChange(stop.value)}
            size="xs"
            variant="quiet"
          >
            <Text
              as="span"
              size="caption"
              tone={stop === nearest ? "foreground" : "muted"}
              weight={stop === nearest ? "medium" : "normal"}
            >
              {stop.label}
            </Text>
          </Button>
        ))}
      </div>
    </div>
  );
}
