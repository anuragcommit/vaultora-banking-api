import { useEffect, useLayoutEffect, useRef } from "react";
import { puppyMotion } from "./puppyMotion";
import { puppyModel } from "./puppyModel";
import clip from "./assets/vaulty.wav";

function soundPlayer() {
  let context,
    ready,
    generation = 0,
    sources = [];
  function stop() {
    generation++;
    sources.forEach((s) => s.stop());
    sources = [];
  }
  return {
    unlock() {
      if (!window.AudioContext) return;
      try {
        if (!context) {
          context = new window.AudioContext();
          ready = fetch(clip)
            .then((r) => r.arrayBuffer())
            .then((b) => context.decodeAudioData(b))

            .catch(() => {});
        }
        if (context.state === "suspended") context.resume().catch(() => {});
      } catch {
        /* Audio is optional. */
      }
    },
    async play(n) {
      stop();
      const request = generation;
      const buffer = await ready;
      if (
        request !== generation ||
        !buffer ||
        context?.state !== "running" ||
        document.hidden
      )
        return;
      for (let i = 0; i < n; i++) {
        const source = context.createBufferSource(),
          gain = context.createGain();
        source.buffer = buffer;
        gain.gain.value = 0.46;
        source.playbackRate.value = i ? 0.93 : 1;
        source.connect(gain).connect(context.destination);
        source.start(context.currentTime + 0.028 + i * 0.39);
        sources.push(source);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          sources = sources.filter((s) => s !== source);
        };
      }
    },
    stop,
    dispose() {
      stop();
      context?.close().catch(() => {});
    },
  };
}

export default function Vaulty({
  mood = "idle",
  signup,
  commands,
  celebrate = false,
}) {
  const canvas = useRef(null),
    brain = useRef(null),
    height = useRef(null);
  useLayoutEffect(() => {
    if (celebrate) return;
    const btn = canvas.current.parentElement,
      h = btn.parentElement.offsetHeight;
    if (height.current !== null) {
      brain.current?.play(window.performance.now(), "switch");
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        btn.animate?.(
          [
            { translate: "0 " + (h - height.current) / 2 + "px" },
            { translate: "0 0" },
          ],
          { duration: 370, easing: "ease-out" },
        );
    }
    height.current = h;
  }, [signup, celebrate]);
  useEffect(() => {
    const el = canvas.current,
      button = el.parentElement;
    let rig;
    try {
      rig = puppyModel(el);
    } catch {
      rig = null;
    }
    if (!rig) {
      if (!celebrate) button.hidden = true;
      return;
    }
    const now = () => window.performance.now(),
      born = now(),
      sound = soundPlayer(),
      motion = puppyMotion(born, sound, celebrate);
    brain.current = motion;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let frame,
      last = 0,
      visible = true,
      x = 0,
      y = 0,
      limits = { width: 60, left: 0, right: 0 };
    function resize() {
      if (celebrate) return;
      const width = button.offsetWidth,
        box = button.parentElement.getBoundingClientRect(),
        left = box.left + button.offsetLeft;
      const panel = button.closest(".form-side").getBoundingClientRect();
      const free = Math.min(panel.right, window.innerWidth) - left - width - 5;
      limits = {
        width,
        left: -Math.min(width * 0.39, Math.max(0, box.width - 310)),
        right: Math.max(0, Math.min(125, free)),
      };
      if (window.innerWidth < 481)
        limits.left = -Math.min(160, box.width - width);
    }
    resize();
    function draw(time) {
      if (document.hidden || !visible) return;
      const still = reduce.matches;
      if (!still) frame = requestAnimationFrame(draw);
      if (last && time - last < (limits.width < 95 ? 38 : 30)) return;
      const dt = last ? Math.min(0.08, (time - last) / 1000) : 0.033;
      last = time;
      const pose = still ? { name: "idle", age: 0 } : motion.tick(time);
      if (el.dataset.state !== pose.name) el.dataset.state = pose.name;
      const offset = rig.render(
        pose,
        still ? 0 : (time - born) / 1000,
        dt,
        x,
        y,
        limits,
      );
      if (!celebrate) button.style.transform = "translateX(" + offset + "px)";
    }
    function restart() {
      cancelAnimationFrame(frame);
      last = 0;
      if (document.hidden || !visible) sound.stop();
      else draw(now());
    }
    function activity(e) {
      if (e.isTrusted === false) return;
      if (
        e.type === "keydown" ||
        e.type === "pointerdown" ||
        e.type === "touchend"
      )
        sound.unlock();
      motion.activity(now());
      if (e.type === "pointermove") {
        const r = el.getBoundingClientRect();
        x = Math.tanh((e.clientX - r.left - r.width / 2) / 180);
        y = Math.tanh((e.clientY - r.top - r.height / 2) / 180);
      }
    }
    if (commands) commands.current = (n) => motion.fail(n, now());
    const events = [
      "pointermove",
      "pointerdown",
      "keydown",
      "touchend",
      "focusin",
      "input",
    ];
    if (!celebrate)
      events.forEach((k) =>
        window.addEventListener(k, activity, { passive: true }),
      );
    window.addEventListener("resize", resize);
    const panel = button.closest(".form-side");
    panel?.addEventListener("transitionend", resize);
    document.addEventListener("visibilitychange", restart);
    reduce.addEventListener("change", restart);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restart();
    });
    observer.observe(el);
    restart();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      rig.dispose();
      sound.dispose();
      brain.current = null;
      if (commands) commands.current = null;
      events.forEach((k) => window.removeEventListener(k, activity));
      window.removeEventListener("resize", resize);
      panel?.removeEventListener("transitionend", resize);
      document.removeEventListener("visibilitychange", restart);
      reduce.removeEventListener("change", restart);
    };
  }, [commands, celebrate]);
  useEffect(
    () => brain.current?.focus(mood, window.performance.now()),
    [mood, signup],
  );
  const puppy = <canvas ref={canvas} data-mood={mood} aria-hidden="true" />;
  if (celebrate) return puppy;
  const play = (kind) => brain.current?.play(window.performance.now(), kind);
  return (
    <button
      type="button"
      className="vaulty"
      aria-label="Play with Vaulty"
      onPointerEnter={() => play("hover")}
      onPointerLeave={() => play("leave")}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        play("click");
      }}
    >
      {puppy}
    </button>
  );
}
