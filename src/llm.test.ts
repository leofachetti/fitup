import { it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
it("reserva cotas e restringe a IA ao servidor e ao titular", async () => {
  const db = new PGlite();
  const a = "00000000-0000-4000-8000-000000000001";
  const take = async () =>
    (
      await db.query<{ result: string }>(
        `select public.reserve_interpretation('${a}') result`,
      )
    ).rows[0].result;
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role;create schema fitup_private;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${a}');`,
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261231210000_interpreter.sql",
        "utf8",
      ),
    );
    for (const role of ["authenticated", "anon"]) {
      await db.exec("set role " + role);
      await expect(take()).rejects.toThrow(/permission/);
      await db.exec("reset role");
    }
    expect(await take()).toBe("denied");
    await db.exec(`insert into fitup_private.llm_access values('${a}')`);
    expect(await take()).toBe("disabled");
    await db.exec(
      "update fitup_private.llm_limits set enabled=true;set role service_role",
    );
    const ticket = await take();
    await db.exec(
      `select public.finish_interpretation('${ticket}','ok',5,100,100);reset role`,
    );
    expect(
      Number(
        (
          await db.query<{ estimated_cost: string }>(
            "select estimated_cost from fitup_private.llm_usage",
          )
        ).rows[0].estimated_cost,
      ),
    ).toBeCloseTo(0.0002, 7);
    for (let i = 1; i < 5; i++) expect(await take()).toHaveLength(36);
    expect(await take()).toBe("limit");
    for (const limit of ["per_day", "global_day", "daily_usd"]) {
      await db.exec(
        `update fitup_private.llm_limits set per_minute=10,per_day=50,global_day=200,daily_usd=1;update fitup_private.llm_limits set ${limit}=0`,
      );
      expect(await take()).toBe("limit");
    }
  } finally {
    await db.close();
  }
}, 30000);

import {
  validate,
  OpenAIInterpreter,
} from "../supabase/functions/interpret-consumption/provider";
import { vi } from "vitest";
import { parse } from "./food";
const drink = "uma latinha de cerveja Heineken de 269 ml zero";
it("resolve embalagens sem chamar IA e mantém a variante", () => {
  const p = parse(drink, []);
  expect(p.unknown).toEqual([]);
  expect(p.parts[0]).toMatchObject({
    name: "Heineken 0.0",
    unit: "ml",
    amount: 269,
  });
  expect(p.parts[0].values.kcal).toBeCloseTo(56.49);
  expect(
    parse("duas latinhas de Heineken zero de 269 ml", []).parts[0].amount,
  ).toBe(538);
  expect(parse("uma latinha de Heineken de 269 ml", []).parts).toHaveLength(0);
});
it("descarta nutrientes, quantidades inválidas e alterações de variante", () => {
  const item = { name: "Heineken zero", amount: 269, unit: "ml", kcal: 999 };
  const check = (change: object) =>
    validate({ status: "ok", items: [{ ...item, ...change }] }, drink);
  expect(check({}).items[0]).not.toHaveProperty("kcal");
  expect(check({ name: "Heineken" }).status).toBe("unclear");
  expect(() => check({ name: "marca inventada" })).toThrow();
  expect(() => check({ amount: -1 })).toThrow();
});
it("usa saída estruturada sem armazenamento e contabiliza tokens", async () => {
  const mock = vi.fn(async (_url: string, _request: RequestInit) =>
    Response.json({
      usage: { input_tokens: 80, output_tokens: 50 },
      status: "completed",
      output: [
        {
          type: "message",
          content: [
            {
              type: "output_text",
              text: JSON.stringify({
                status: "ok",
                items: [{ name: "Heineken zero", unit: "ml", amount: 269 }],
              }),
            },
          ],
        },
      ],
    }),
  );
  vi.stubGlobal("fetch", mock);
  try {
    const result = await new OpenAIInterpreter("test").interpret(drink);
    expect(result).toMatchObject({ status: "ok", input: 80, output: 50 });
    expect(JSON.parse(String(mock.mock.calls[0][1].body))).toMatchObject({
      store: false,
      max_output_tokens: 400,
      text: { format: { strict: true, type: "json_schema" } },
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

import { validateEstimate } from "../supabase/functions/interpret-consumption/provider";
it("restringe estimativas a um item e rejeita nutrientes incompatíveis", () => {
  const item = {
    name: "bolo",
    amount: 60,
    unit: "g",
    per100: { kcal: 200, proteina: 5, carbo: 45, gordura: 0 },
  };
  const call = (items: unknown[]) =>
    validateEstimate({ status: "ok", items }, "uma fatia de bolo");
  expect(call([item]).items[0]).toEqual(item);
  expect(() => call([item, item])).toThrow();
  for (const bad of [
    { kcal: 850 },
    { gordura: -1 },
    { carbo: NaN },
    { proteina: 120 },
  ]) {
    expect(() =>
      call([{ ...item, per100: { ...item.per100, ...bad } }]),
    ).toThrow();
  }
});
