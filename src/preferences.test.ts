import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
it("isola preferências por identidade e bloqueia acesso anônimo", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
 create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
 grant usage on schema auth to authenticated;`);
    await db.exec(
      readFileSync(
        "supabase/migrations/20261230000100_preferences.sql",
        "utf8",
      ),
    );
    await db.exec(`set role authenticated; set app.uid='00000000-0000-4000-8000-000000000001';
 insert into avatar_preferences(avatar,color) values ('feminino','azul')`);
    expect(
      (await db.query("select * from avatar_preferences")).rows,
    ).toHaveLength(1);
    await db.exec("set app.uid='00000000-0000-4000-8000-000000000002'");
    expect(
      (await db.query("select * from avatar_preferences")).rows,
    ).toHaveLength(0);
    expect(
      (
        await db.query(
          "update avatar_preferences set color='verde' returning *",
        )
      ).rows,
    ).toHaveLength(0);
    await expect(
      db.exec(
        "insert into avatar_preferences values ('00000000-0000-4000-8000-000000000001','masculino','preto')",
      ),
    ).rejects.toThrow(/row-level security/);
    await db.exec("reset role; set role anon");
    await expect(db.query("select * from avatar_preferences")).rejects.toThrow(
      /permission denied/,
    );
  } finally {
    await db.close();
  }
}, 30000);
