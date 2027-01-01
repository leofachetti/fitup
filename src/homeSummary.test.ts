import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { it } from "vitest";
it("saldo por conta, meta vigente e acesso anônimo", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create schema auth; create role anon; create role authenticated;
create function auth.uid() returns int language sql as $$select current_setting('test.uid')::int$$;
create table diary_profiles(owner_id int,zone text);
create table meals(owner_id int,day date,nutrients jsonb);
create table goal_versions(owner_id int,starts date,revision int,nutrients jsonb);
create table daily_targets(owner_id int,day date,nutrients jsonb);
create table avatar_preferences(user_id int,avatar text,color text);
grant select on all tables in schema public to authenticated;
grant usage on schema auth to authenticated;
insert into diary_profiles values(1,'UTC');
insert into meals values(1,current_date,'{"kcal":20.5}'),(2,current_date,'{"kcal":90}'),(1,current_date-1,'{"kcal":10}');
insert into goal_versions values(1,current_date,1,'{"kcal":10}'),(1,current_date,2,'{"kcal":25}'),(1,current_date+1,3,'{"kcal":30}');
`);
    await db.exec(
      readFileSync(
        "supabase/migrations/20270101125500_home_summary.sql",
        "utf8",
      ),
    );
    const read = async () =>
      (
        await db.query<{ s: { consumed: number; goal: number | null } }>(
          "select home_summary('UTC') s",
        )
      ).rows[0].s;
    await db.exec("set role authenticated; set test.uid='1'");
    assert.equal((await read()).consumed, 20.5);
    assert.equal((await read()).goal, 25);
    await db.exec(
      `reset role;insert into daily_targets values(1,current_date,'{"kcal":50}');set role authenticated;`,
    );
    assert.equal((await read()).goal, 50);
    await db.exec("set test.uid='2'");
    assert.equal((await read()).goal, null);
    assert.equal((await read()).consumed, 90);
    await db.exec("set role anon");
    await assert.rejects(read, /permission denied/);
  } finally {
    await db.close();
  }
}, 20000);
