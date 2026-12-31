import { useLayoutEffect, useRef, useState } from "react";

export type View = "show" | "edit" | "history" | "settings" | "best" | "chart";
type Mode =
  | "catalog"
  | "label"
  | "repeat"
  | "goal"
  | "modify"
  | "entry"
  | "voice"
  | "recipes";
type Screen = "diary" | View | Mode;

// Keep only an opaque session marker and depth in the browser, never diary data.
export function useNavigation() {
  const [session] = useState(() => crypto.randomUUID());
  const stack = useRef<Screen[]>(["diary"]);
  const [depth, setDepth] = useState(0);
  const moving = useRef(false);
  useLayoutEffect(() => {
    history.replaceState({ fitup: session, depth: 0 }, "");
    function onPop(e: PopStateEvent) {
      moving.current = false;
      const next = e.state?.depth;
      if (e.state?.fitup !== session || !Number.isInteger(next) || next < 0) {
        stack.current = ["diary"];
        history.replaceState({ fitup: session, depth: 0 }, "");
        setDepth(0);
        return;
      }
      // A completed form must not be reopened by Forward.
      if (next >= stack.current.length) {
        history.go(stack.current.length - 1 - next);
        return;
      }
      setDepth(next);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [session]);

  function push(screen: Screen) {
    if (moving.current || stack.current[depth] === screen) return;
    history.pushState({ fitup: session, depth: depth + 1 }, "");
    stack.current.splice(depth + 1, Infinity, screen);
    setDepth(depth + 1);
    window.scrollTo(0, 0);
  }
  function back(to = depth - 1, finish = false) {
    if (
      moving.current ||
      to < 0 ||
      to >= depth ||
      history.state?.fitup !== session ||
      history.state.depth !== depth
    )
      return;
    moving.current = true;
    if (finish) stack.current.length = to + 1;
    history.go(to - depth);
  }
  const screen = stack.current[depth];
  const mode =
    screen === "catalog" ||
    screen === "label" ||
    screen === "repeat" ||
    screen === "modify" ||
    screen === "goal" ||
    screen === "entry" ||
    screen === "voice" ||
    screen === "recipes"
      ? screen
      : null;
  const progress = stack.current[1] === "show" && depth > 0;
  const view = progress
    ? (stack.current[mode ? depth - 1 : depth] as View)
    : "show";
  return {
    correcting:
      mode === "modify" ||
      (mode === "voice" && stack.current[depth - 1] === "modify"),
    mode,
    progress,
    view,
    push,
    back,
    tab: (show: boolean) =>
      show ? (progress ? back(1) : push("show")) : back(0),
    go: (next: View) => (next === "show" ? back(1, true) : push(next)),
    finish: () =>
      back(
        mode === "voice" && stack.current[depth - 1] === "modify"
          ? depth - 2
          : depth - 1,
        true,
      ),
  };
}
