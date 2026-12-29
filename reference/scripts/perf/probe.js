// Runs in every trial's page before the app's own scripts, and nowhere else: it samples the
// frames, counts long tasks and makes Math.random the same in every run.
const frames = [];
const tasks = [];
function sampleFrame() {
  // biome-ignore lint/plugin/no-reassignment: append a timestamp without copying the buffer each frame
  frames[frames.length] = performance.now();
  requestAnimationFrame(sampleFrame);
}
requestAnimationFrame(sampleFrame);
new PerformanceObserver((entries) => {
  for (const entry of entries.getEntries()) {
    // biome-ignore lint/plugin/no-reassignment: append to the observation buffer
    tasks[tasks.length] = entry.startTime;
  }
}).observe({ type: 'longtask' });
// What happened since `start` (a performance.now() of this page), up to the next frame.
Object.defineProperty(window, 'readFrames', {
  value: async (start) => {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const end = performance.now();
    // a hidden page gets no frames, so its numbers would mean nothing
    if (document.hidden) {
      throw Error('Background tab');
    }
    const first = frames.findLastIndex((time) => time <= start);
    const times = frames.slice(Math.max(first, 0));
    return {
      ms: end - start,
      gaps: times.slice(1).map((time, index) => time - times[index]),
      longTasks: tasks.filter((time) => time >= start).length,
    };
  },
});
const sequence = function* () {
  // biome-ignore lint/plugin/no-let: seeded browser random stream
  let seed = 42;
  while (true) {
    // biome-ignore lint/plugin/no-reassignment: advance the seeded generator
    seed = (seed * 16807) % 2147483647;
    yield seed / 2147483647;
  }
};
const random = sequence();
Object.defineProperty(Math, 'random', { value: () => random.next().value });
