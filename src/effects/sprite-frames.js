function frameAt(frames, ageMs) {
  const duration = frames.reduce((ms, frame) => ms + frame.durationMs, 0);
  let offset = Math.max(0, ageMs) % duration;
  for (const frame of frames) {
    if (offset < frame.durationMs) return frame;
    offset -= frame.durationMs;
  }
  return frames[0];
}

export { frameAt };
