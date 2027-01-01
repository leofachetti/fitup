import { defaults, fromStorage } from "./measures";
import { createClient } from "@supabase/supabase-js";
import type { Entry, Goal, Values } from "./domain";

export const client = createClient(
  "https://jsqnyzvqkfrjdqzxfttd.supabase.co",
  "sb_publishable_wZYk4wLZ_1-NRge3AfckCQ_X5L8eqT3",
  { auth: { flowType: "pkce", storageKey: "fitup-auth-v1" } },
);
export function civil(now: Date, zone: string) {
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return {
    day: parts.year + "-" + parts.month + "-" + parts.day,
    time: parts.hour + ":" + parts.minute,
  };
}
export type Diary = {
  assessments: import("./measures").Assessment[];
  pref: import("./measures").Pref;
  labels: import("./food").Label[];
  recipes: import("./food").Recipe[];
  zone: string;
  goals: Goal[];
  targets: Record<string, Values>;
  entries: Entry[];
};
export type Summary = {
  zone: string;
  day: string;
  consumed: number;
  goal: number | null;
  avatar: Diary["pref"]["avatar"] | null;
  color: Diary["pref"]["color"] | null;
};

export async function loadSummary(
  zone: string,
  signal: AbortSignal,
): Promise<Summary> {
  const { data } = await client
    .rpc("home_summary", { device_zone: zone })
    .abortSignal(signal)
    .throwOnError();
  if (!data) throw Error();
  return data;
}

export async function loadDiary(owner: string): Promise<Diary> {
  const profile = () =>
    client
      .from("diary_profiles")
      .select("zone")
      .eq("owner_id", owner)
      .maybeSingle()
      .throwOnError();
  let { data } = await profile();
  if (!data) {
    const { error } = await client.from("diary_profiles").insert({
      owner_id: owner,
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    });
    if (error && error.code !== "23505") throw error;
    data = (await profile()).data;
  }
  if (!data) throw Error();
  async function rows(table: string, order: string) {
    const all = [];
    for (let offset = 0; ; offset += 500) {
      const { data } = await client
        .from(table)
        .select()
        .eq("owner_id", owner)
        .order(order)
        .range(offset, offset + 499)
        .throwOnError();
      all.push(...data);
      if (data.length < 500) return all;
    }
  }
  const [versions, days, meals, recipes, assessments, pref, labels] =
    await Promise.all([
      rows("goal_versions", "revision"),
      rows("daily_targets", "day"),
      rows("meals", "id"),
      rows("recipe_versions", "revision"),
      rows("assessments", "day"),
      client
        .from("avatar_preferences")
        .select("avatar,color,criteria,favorite_id,restart_id")
        .eq("user_id", owner)
        .maybeSingle()
        .throwOnError(),
      rows("label_versions", "revision"),
    ]);
  return {
    zone: data.zone,
    assessments: assessments.map(fromStorage),
    pref: pref.data ?? defaults,
    labels,
    recipes: recipes.map((r) => ({
      name: r.name,
      id: r.id,
      parts: r.parts,
      portions: r.portions,
    })),
    goals: versions.map((v) => ({
      start: v.starts,
      values: v.nutrients,
      plan: v.plan,
    })),
    targets: Object.fromEntries(days.map((d) => [d.day, d.nutrients])),
    entries: meals.map((m) => ({
      id: m.id,
      parts: m.parts ?? undefined,
      name: m.name,
      date: m.day,
      time: m.eaten_at.slice(0, 5),
      values: m.nutrients,
    })),
  };
}
export async function write(
  owner: string,
  action: () => PromiseLike<{ error: unknown }>,
) {
  if ((await client.auth.getSession()).data.session?.user.id !== owner)
    throw Error();
  const { error } = await action();
  if (error) throw error;
}
export const addGoal = (owner: string, id: string, g: Goal) =>
  client.from("goal_versions").insert({
    owner_id: owner,
    id,
    starts: g.start,
    nutrients: g.values,
    plan: g.plan,
  });
export function putMeal(owner: string, e: Entry, editing: boolean) {
  const row = {
    parts: e.parts ?? null,
    name: e.name,
    eaten_at: e.time,
    nutrients: e.values,
  };
  const table = client.from("meals");
  return editing
    ? table.update(row).eq("owner_id", owner).eq("id", e.id).select().single()
    : table.insert({ owner_id: owner, ...row, id: e.id, day: e.date });
}
export const removeMeal = (owner: string, id: string) =>
  client
    .from("meals")
    .delete()
    .eq("owner_id", owner)
    .eq("id", id)
    .select()
    .single();
export const addRecipe = (owner: string, r: import("./food").Recipe) =>
  client.from("recipe_versions").insert({ ...r, owner_id: owner });
export const addLabel = (owner: string, label: import("./food").Label) =>
  client.from("label_versions").insert({ ...label, owner_id: owner });
