import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getAppBaseUrl } from "@/lib/email/mailer";

describe("getAppBaseUrl (blindaje de enlaces en correos)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("usa http://localhost:3000 por defecto en entorno local", () => {
    expect(getAppBaseUrl()).toBe("http://localhost:3000");
  });

  it("respeta NEXT_PUBLIC_APP_URL y quita barras finales", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://project-aulasync.vercel.app///";
    expect(getAppBaseUrl()).toBe("https://project-aulasync.vercel.app");
  });

  it("en Vercel usa VERCEL_PROJECT_PRODUCTION_URL si falta NEXT_PUBLIC_APP_URL", () => {
    process.env.VERCEL = "1";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "project-aulasync.vercel.app";
    expect(getAppBaseUrl()).toBe("https://project-aulasync.vercel.app");
  });

  it("en Vercel ignora NEXT_PUBLIC_APP_URL si apunta por error a localhost", () => {
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "project-aulasync.vercel.app";
    expect(getAppBaseUrl()).toBe("https://project-aulasync.vercel.app");
  });

  it("en Vercel ignora 127.0.0.1 y cae a VERCEL_URL en despliegues preview", () => {
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "http://127.0.0.1:3000/";
    process.env.VERCEL_URL = "project-aulasync-git-main.vercel.app";
    expect(getAppBaseUrl()).toBe("https://project-aulasync-git-main.vercel.app");
  });

  it("en local permite NEXT_PUBLIC_APP_URL apuntando a localhost en otro puerto", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3001/";
    expect(getAppBaseUrl()).toBe("http://localhost:3001");
  });
});
