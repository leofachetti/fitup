import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
it("fecha dias sem consumo, preserva versões e separa contas", async () => {
  const db = new PGlite();
  try {
    const a = "00000000-0000-4000-8000-000000000001",
      b = "00000000-0000-4000-8000-000000000002";
    const nutrients = '{"kcal":2000,"proteina":100,"carbo":250,"gordura":60}';
    const plan =
      '{"profile":"Personalizado","unit":"g","amounts":[100,250,60]}';
    await db.exec(`create role anon; create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${a}'),('${b}');
 create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
 grant usage on schema auth to authenticated;`);
    await db.exec(
      readFileSync("supabase/migrations/20261230134611_diary.sql", "utf8"),
    );
    await db.exec(
      readFileSync("supabase/migrations/20261230153000_recipes.sql", "utf8"),
    );
    for (const file of [
      "20261230000100_preferences",
      "20261230180000_assessments",
      "20261230200000_comparisons",
      "20261231090000_labels",
    ])
      await db.exec(
        readFileSync("supabase/migrations/" + file + ".sql", "utf8"),
      );
    await db.exec(`set role authenticated;set app.uid='${a}';
 insert into diary_profiles(zone) values ('UTC');
 insert into label_versions(owner_id,id,name,amount,unit,kcal,proteina,carbo,gordura) values(auth.uid(),auth.uid(),'Produto',30,'g',100,15,10,0);
 insert into assessments(owner_id,id,day,waist) values(auth.uid(),auth.uid(),current_date-2,90);
 insert into avatar_preferences(avatar,color,favorite_id) values('masculino','azul',auth.uid());
 insert into recipe_versions(owner_id,id,name,portions,parts) values(auth.uid(),gen_random_uuid(),'Teste',2,'[{}]');
 insert into meals(id,day,eaten_at,name,nutrients) values ('${a}',current_date-1,'10:30','Teste','${nutrients}');
 insert into goal_versions(id,starts,nutrients,plan) values ('${a}',current_date,'${nutrients}','${plan}');`);
    await expect(
      db.exec(
        `insert into goal_versions(id,starts,nutrients,plan) values ('${b}',current_date-1,'${nutrients}','${plan}')`,
      ),
    ).rejects.toThrow(/row-level/);
    await expect(
      db.exec("update goal_versions set starts=current_date"),
    ).rejects.toThrow(/permission/);
    await db.exec(`reset role; insert into goal_versions(id,starts,nutrients,plan) values ('${b}',current_date-2,'${nutrients}','${plan}');
 select fitup_private.close_days();select fitup_private.close_days();
 set role authenticated;update meals set name='Correção';`);
    expect(
      (
        await db.query(
          "select * from daily_targets where version_id='" + b + "'",
        )
      ).rows,
    ).toHaveLength(2);
    await expect(db.exec("update label_versions set kcal=1")).rejects.toThrow(
      /permission/,
    );
    await db.exec(`set app.uid='${b}';delete from meals`);
    await expect(
      db.exec(
        `insert into label_versions(owner_id,id,name,amount,unit,kcal,proteina,carbo,gordura) values('${a}',gen_random_uuid(),'Teste',30,'g',100,15,10,0)`,
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      db.exec(
        `insert into avatar_preferences(avatar,color,restart_id) values('feminino','verde','${a}')`,
      ),
    ).rejects.toThrow(/foreign key/);
    for (const table of [
      "assessments",
      "recipe_versions",
      "label_versions",
      "daily_targets",
      "goal_versions",
      "diary_profiles",
      "meals",
    ]) {
      expect((await db.query("select * from " + table)).rows).toHaveLength(0);
      await db.exec("set role anon");
      await expect(db.query("select * from " + table)).rejects.toThrow(
        /permission/,
      );
      await db.exec("set role authenticated");
    }
    await db.exec(`set app.uid='${a}'`);
    await db.exec("delete from assessments");
    expect(
      (await db.query("select favorite_id from avatar_preferences")).rows,
    ).toEqual([{ favorite_id: null }]);
    expect((await db.query("select name from meals")).rows).toEqual([
      { name: "Correção" },
    ]);
  } finally {
    await db.close();
  }
}, 30000);

import { civil } from "./cloud";
it("segue o fuso do perfil na virada do ano", () => {
  expect(civil(new Date("2027-01-01T02:59:00Z"), "America/Fortaleza")).toEqual({
    day: "2026-12-31",
    time: "23:59",
  });
});
