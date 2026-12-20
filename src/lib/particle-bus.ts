// Which shape the background particles should take. Sections write it as they
// scroll into view; the particle field reads it. Plain module state, so it
// works before the field (loaded lazily) exists.
let current = "name";
const listeners = new Set<(shape: string) => void>();

export function setShape(shape: string) {
  if (shape === current) return;
  current = shape;
  listeners.forEach((listener) => listener(shape));
}

export const getShape = () => current;

export function onShape(listener: (shape: string) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
