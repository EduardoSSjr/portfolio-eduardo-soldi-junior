import { expect, test } from "@playwright/test";

const TAILOR_RESUME = "tailor-resume — Skill de IA para adaptar currículos";
const N8N = "Automação de Relatórios com n8n";
const VBA = "Integração de IA com Excel via VBA";
const BANKUP = "Bankup — Sistema Financeiro Web";
const PROJETOS = [TAILOR_RESUME, N8N, VBA, BANKUP];
const REPOSITORIO_TAILOR_RESUME = "https://github.com/EduardoSSjr/tailor-resume";

// A lista mostra só o nome curto do projeto, antes do travessão.
const tituloCurto = (titulo) => titulo.split(" — ")[0];

const secaoProjetos = (page) => page.getByRole("region", { name: "Projetos em destaque" });
const listaDeProjetos = (page) => secaoProjetos(page).getByRole("navigation", { name: "Projetos" });
const itensDaLista = (page) => listaDeProjetos(page).getByRole("link");
const itemDaLista = (page, titulo) => itensDaLista(page).filter({ hasText: tituloCurto(titulo) });
const projeto = (page, titulo) => secaoProjetos(page).getByRole("article", { name: titulo });

const irParaProjetos = (page) =>
  secaoProjetos(page).evaluate((secao) => secao.scrollIntoView({ block: "start" }));

// Índice do item destacado na lista (o projeto que está na tela), ou -1.
const indiceAtual = (page) =>
  itensDaLista(page).evaluateAll((itens) => itens.findIndex((item) => item.getAttribute("aria-current") === "true"));

// Espera a rolagem terminar (duas leituras iguais seguidas) e devolve o scrollY final.
async function scrollParado(page) {
  let anterior = -1;
  await expect
    .poll(async () => {
      const atual = await page.evaluate(() => window.scrollY);
      const parado = atual === anterior;
      anterior = atual;
      return parado;
    })
    .toBe(true);
  return anterior;
}

async function rolar(page, deltaY) {
  await page.mouse.wheel(0, deltaY);
  return scrollParado(page);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await irParaProjetos(page);
});

test("a lista mostra tailor-resume, n8n, VBA e Bankup, nessa ordem", async ({ page }) => {
  await expect(itensDaLista(page)).toHaveCount(4);
  for (const [indice, titulo] of PROJETOS.entries()) {
    await expect(itensDaLista(page).nth(indice)).toContainText(tituloCurto(titulo));
  }
});

test("os quatro projetos aparecem em sequência, na mesma ordem", async ({ page }) => {
  const titulos = secaoProjetos(page).getByRole("article").getByRole("heading", { level: 3 });
  await expect(titulos).toHaveText(PROJETOS);
});

test("o tailor-resume vem completo", async ({ page }) => {
  const tailor = projeto(page, TAILOR_RESUME);
  await expect(tailor.getByText("Código aberto", { exact: true })).toBeVisible();
  await expect(tailor.getByText("Em evolução", { exact: true })).toBeVisible();
  await expect(tailor.getByText("Skill de IA", { exact: true })).toBeVisible();
  await expect(tailor).toContainText("sem nunca inventar experiência");
  await expect(tailor).toContainText("Contexto");
  await expect(tailor).toContainText("pedir isso a uma IA genérica");
  await expect(tailor).toContainText("Resultado");
  await expect(tailor).toContainText("qualquer um pode clonar o repositório");
  await expect(tailor.getByRole("list", { name: "Tecnologias usadas" })).toContainText(
    "Spec-Driven Development",
  );
  await expect(tailor.getByRole("link", { name: "Ver no GitHub" })).toHaveAttribute(
    "href",
    REPOSITORIO_TAILOR_RESUME,
  );
});

for (const [titulo, origem] of [
  [N8N, "Corporativo"],
  [VBA, "Corporativo"],
  [BANKUP, "Acadêmico"],
]) {
  test(`projeto sem código público "${titulo}" mostra ${origem}, sem repositório nem evolução`, async ({
    page,
  }) => {
    const item = projeto(page, titulo);
    await expect(item.getByText(origem, { exact: true })).toBeVisible();
    await expect(item.getByRole("link")).toHaveCount(0);
    await expect(item).not.toContainText("Em evolução");
  });
}

test.describe("desktop: lista fixa ao lado dos projetos", () => {
  // A rolagem é sempre a do navegador: nenhum trecho preso, nenhum encaixe que
  // puxe a página sozinho. Um giro de 100px rola a página exatamente 100px.
  test("cada giro da roda rola a página normalmente, sem trecho preso", async ({ page }) => {
    let anterior = await scrollParado(page);

    for (let passo = 0; passo < 8; passo += 1) {
      const atual = await rolar(page, 100);
      expect(atual - anterior).toBe(100);
      anterior = atual;
    }
  });

  test("rolando, o destaque da lista acompanha o projeto na tela, em ordem", async ({ page }) => {
    const vistos = [];

    for (let passo = 0; passo < 40 && vistos.at(-1) !== 3; passo += 1) {
      await rolar(page, 100);
      const atual = await indiceAtual(page);
      if (atual !== -1 && atual !== vistos.at(-1)) vistos.push(atual);
      await expect(listaDeProjetos(page)).toBeInViewport();
    }

    expect(vistos).toEqual([0, 1, 2, 3]);
  });

  test("clicar num item da lista leva ao projeto dele, nos dois sentidos", async ({ page }) => {
    await itemDaLista(page, BANKUP).click();
    await scrollParado(page);
    await expect(projeto(page, BANKUP).getByRole("heading", { level: 3 })).toBeInViewport();
    await expect(itemDaLista(page, BANKUP)).toHaveAttribute("aria-current", "true");

    await itemDaLista(page, TAILOR_RESUME).click();
    await scrollParado(page);
    await expect(projeto(page, TAILOR_RESUME).getByRole("heading", { level: 3 })).toBeInViewport();
    await expect(itemDaLista(page, TAILOR_RESUME)).toHaveAttribute("aria-current", "true");
  });

  test("pelo teclado, Enter num item leva o foco ao projeto", async ({ page }) => {
    await itemDaLista(page, VBA).focus();
    await page.keyboard.press("Enter");

    await expect(projeto(page, VBA)).toBeFocused();
  });
});

test.describe("menos movimento", () => {
  test.use({ reducedMotion: "reduce" });

  test("clicar num item da lista leva ao projeto", async ({ page }) => {
    await itemDaLista(page, BANKUP).click();

    await expect(projeto(page, BANKUP).getByRole("heading", { level: 3 })).toBeInViewport();
  });
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("os projetos aparecem em sequência, sem a lista lateral", async ({ page }) => {
    await expect(listaDeProjetos(page)).toBeHidden();
    await expect(secaoProjetos(page).getByRole("article")).toHaveCount(4);
  });

  test("a página não rola para os lados", async ({ page }) => {
    const rolaParaOsLados = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(rolaParaOsLados).toBe(false);
  });
});

// As entradas no scroll não podem tirar conteúdo da árvore de acessibilidade
// (visibility: hidden): getByRole só encontra o que um leitor de tela encontra.
test("os projetos já estão acessíveis a leitores de tela antes de rolar até eles", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 2, name: "Projetos em destaque" })).toBeAttached();
  await expect(secaoProjetos(page).getByRole("article")).toHaveCount(4);
});

test("a página não tem links para # nem janela de detalhes", async ({ page }) => {
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  // getByRole ignora elementos ocultos; um modal fechado passaria despercebido.
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
});
