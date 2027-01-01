import { useLayoutEffect, useRef, useState } from "react";

export type View = "show" | "edit" | "history" | "settings" | "best" | "chart";
type Mode =
  | "calendar"
  | "report"
  | "timeline"
  | "catalog"
  | "label"
  | "repeat"
  | "goal"
  | "modify"
  | "entry"
  | "keyboard"
  | "voice"
  | "recipeDetail"
  | "recipeEdit"
  | "recipes";
type Screen =
  "adjust" | "preferences" | "home" | "menu" | "diary" | View | Mode;

// Keep only an opaque session marker and depth in the browser, never diary data.
export function useNavigation() {
  const [session] = useState(() => crypto.randomUUID());
  const stack = useRef<Screen[]>(["home"]);
  const [depth, setDepth] = useState(0);
  const moving = useRef(false);
  useLayoutEffect(() => {
    history.replaceState({ fitup: session, depth: 0 }, "");
    function onPop(e: PopStateEvent) {
      moving.current = false;
      const next = e.state?.depth;
      if (e.state?.fitup !== session || !Number.isInteger(next) || next < 0) {
        stack.current = ["home"];
        history.replaceState({ fitup: session, depth: 0 }, "");
        setDepth(0);
        return;
      }
      // A completed form must not be reopened by Forward.
      if (next >= stack.current.length) {
        history.go(stack.current.length - 1 - next);
        return;
      }
      if (stack.current[next + 1] === "adjust") stack.current.length = next + 1;
      setDepth(next);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [session]);

  const [, refresh] = useState(0);
  function push(screenName: Screen) {
    if (moving.current || stack.current[depth] === screenName) return;
    if (screenName === "diary" && progress && root === 1 && depth > 1) {
      stack.current[1] = "diary";
      back(1, true);
      return;
    }
    if (
      screen === "menu" ||
      (screenName === "diary" && progress && root === 1)
    ) {
      stack.current.splice(depth, Infinity, screenName);
      refresh((n) => n + 1);
      window.scrollTo(0, 0);
      return;
    }
    history.pushState({ fitup: session, depth: depth + 1 }, "");
    stack.current.splice(depth + 1, Infinity, screenName);
    setDepth(depth + 1);
    if (screenName !== "adjust") window.scrollTo(0, 0);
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
  const adjusting = stack.current[depth] === "adjust";
  const parentDepth = adjusting ? depth - 1 : depth;
  const screen = stack.current[parentDepth];
  const mode =
    screen === "calendar" ||
    screen === "report" ||
    screen === "timeline" ||
    screen === "catalog" ||
    screen === "label" ||
    screen === "repeat" ||
    screen === "modify" ||
    screen === "goal" ||
    screen === "entry" ||
    screen === "keyboard" ||
    screen === "voice" ||
    screen === "recipeDetail" ||
    screen === "recipeEdit" ||
    screen === "recipes"
      ? screen
      : null;
  const root = stack.current.indexOf("show");
  const progress = screen === "settings" || (root > 0 && depth >= root);
  const view = progress
    ? (stack.current[mode ? depth - 1 : depth] as View)
    : "show";
  return {
    screen,
    draftNav: {
      active: adjusting,
      open: () => push("adjust"),
      close: () => back(depth - 1, true),
    },
    fromHome:
      depth === 1 ||
      (depth === 2 &&
        (mode === "recipeDetail" ||
          (mode === "voice" && stack.current[1] === "preferences"))),
    correcting:
      mode === "modify" ||
      (mode === "voice" && stack.current[parentDepth - 1] === "modify"),
    mode,
    progress,
    view,
    push,
    back,
    tab: (show: boolean) =>
      show
        ? progress
          ? back(root)
          : push("show")
        : root === 2
          ? back(1)
          : push("diary"),
    go: (next: View) =>
      next === "show"
        ? back(
            screen === "settings" && stack.current[depth - 1] === "preferences"
              ? depth - 1
              : root,
            true,
          )
        : push(next),
    finish: () =>
      back(
        (mode === "voice" && stack.current[depth - 1] === "preferences") ||
          mode === "recipeDetail" ||
          (mode === "recipeEdit" &&
            stack.current[depth - 1] === "recipeDetail") ||
          (mode === "voice" && stack.current[depth - 1] === "modify")
          ? depth - 2
          : depth - 1,
        true,
      ),
  };
}
