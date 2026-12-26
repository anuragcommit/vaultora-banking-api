// All deadlines use one monotonic clock. Replacing a state cancels its completion.
export function puppyMotion(now, sound, celebrate = false) {
  let last = now,
    stage = 0,
    lastBark = -Infinity,
    previousAttempt = 0,
    mood = "idle",
    hovered = false;
  let state = { name: "idle", start: now, priority: 0 };
  function enter(name, time, priority, duration = Infinity, done = null) {
    if (state.name === "barking" || state.name === "wave") sound.stop();
    state = { name, start: time, priority, end: time + duration, done };
  }
  const normal = (time) => enter("idle", time, 0);
  const finish = (time) => {
    normal(time);
    privacy(time);
  };
  function privacy(time) {
    if (state.priority > 5) return;
    if (mood === "cover" || mood === "away") {
      if (state.name !== mood) enter(mood, time, 5);
    } else if (state.priority === 5) normal(time);
  }
  function activity(time) {
    last = time;
    stage = 0;
    if (["rest", "settle"].includes(state.name))
      enter("wake", time, 4, 2650, finish);
    else if (state.name === "walk") enter("return", time, 2, 950, finish);
    else if (state.name === "alert") normal(time);
  }
  if (celebrate) enter("celebrate", now, 6);
  return {
    activity,
    focus(value, time) {
      mood = value;
      privacy(time);
    },
    play(time, kind) {
      if (kind === "switch") {
        previousAttempt = 0;
        lastBark = -Infinity;
        mood = "idle";
        last = time;
        stage = 0;
        enter("hop", time, 3, 540, finish);
        return;
      }
      if (kind === "leave") {
        hovered = false;
        return;
      }
      if (kind === "hover") {
        if (hovered) return;
        hovered = true;
        if (state.priority === 0 && state.name === "idle" && time - last < 5000)
          enter("curious", time, 3, 650, finish);
      } else if (state.priority < 3 || state.name === "curious") {
        activity(time);
        if (state.priority < 4) {
          enter("wave", time, 3, 720, finish);
          sound.play(1);
        }
      }
    },
    fail(n, time) {
      if (!n) {
        previousAttempt = 0;
        lastBark = -Infinity;
        if (state.priority === 6 || state.name === "alert") finish(time);
        return;
      }
      if (n <= previousAttempt) return;
      previousAttempt = n;
      last = time;
      stage = 0;
      if (n < 3) {
        enter(n === 1 ? "suspicious" : "guard", time, 6, 1850, finish);
        return;
      }
      if (time - lastBark < 4000) return;
      lastBark = time;
      const count = n === 3 ? 2 : 1;
      enter("barking", time, 6, count * 390 + 140, (t) => {
        enter("alert", t, 0);
        privacy(t);
      });
      state.count = count;
      sound.play(count);
    },
    tick(time) {
      if (time >= state.end) state.done?.(time);
      const idle = time - last;
      if (state.priority < 2) {
        if (idle >= 20000 && stage < 3) {
          stage = 3;
          enter("settle", time, 1, 2100, (t) => enter("rest", t, 1));
        } else if (idle >= 10000 && stage < 2) {
          stage = 2;
          enter("walk", time, 1);
        } else if (idle >= 5000 && stage < 1) {
          stage = 1;
          enter("jump", time, 2, 1230, finish);
        }
      }
      return {
        name: state.name,
        age: (time - state.start) / 1000,
        count: state.count,
        mood,
      };
    },
  };
}
