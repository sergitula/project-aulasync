import { expect, test } from "@playwright/test";

test.describe("Flujo público, temas, privacidad y responsividad", () => {
  test("inicia en Modo Oscuro por defecto, alterna a Modo Claro y persiste al recargar", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/dark/);

    const toggle = page.getByRole("button", { name: /Cambiar a modo claro/i });
    await toggle.click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("muestra páginas públicas (/horarios, /precios, /login) sin exponer PII", async ({
    page,
  }) => {
    await page.goto("/horarios");
    await expect(
      page.getByRole("heading", { name: /Disponibilidad de horarios/i })
    ).toBeVisible();
    // Verificar que no aparezca terminología vieja
    await expect(page.locator("body")).not.toContainText(/Cambio de Chip/i);

    // Alternar entre Vista Lista y Vista Tabla (admite grilla con turnos o estado vacío)
    const tableBtn = page.getByRole("button", { name: /Vista Tabla/i });
    if (await tableBtn.isVisible()) {
      await tableBtn.click();
      await expect(
        page
          .locator("table")
          .or(page.getByText(/No hay franjas horarias publicadas/i))
          .first()
      ).toBeVisible();
    }

    await page.goto("/precios");
    await expect(
      page.getByRole("heading", {
        name: /Clases particulares, materias y tarifas/i,
      })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Tarifas y promociones vigentes/i })
    ).toBeVisible();
    await expect(page.getByText(/Docente a cargo/i)).toBeVisible();
    await expect(page.getByText(/Franco Tula/i)).toBeVisible();

    await page.goto("/login");
    await expect(
      page.getByRole("button", { name: /Continuar con Google/i })
    ).toBeVisible();
  });

  test("protege rutas privadas redirigiendo invitados a /login", async ({
    page,
  }) => {
    const protectedRoutes = [
      "/admin",
      "/admin/configuracion",
      "/admin/cuenta-corriente",
      "/admin/alumnos",
      "/mi-cuenta",
      "/mis-clases",
      "/perfil",
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("es responsivo en pantalla móvil de 375px con menú hamburguesa", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const menuButton = page.getByRole("button", { name: /Abrir navegación/i });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    await expect(
      page.locator("header nav").getByRole("link", { name: "Horarios" }).last()
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 2
      );
    });
    expect(hasHorizontalOverflow).toBe(false);
  });
});
