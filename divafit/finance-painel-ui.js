import { household, personalView, companyLabels, companySummary, applyBook, controlYear, costsAt, positions } from "./finance-control.js";
import { reais, centavos } from "./finance-domain.js";
import {
  reportCoverageEnd,
  FINANCE_NAMES,
  MONTHS,
  EXPENSE_CATEGORIES,
  familySummary,
  familySeries,
  faturamento,
  annualRevenueToDate,
  annualSeries,
  rateFor,
  closingText,
  closingDetails,
  parseClassNames,
  weekDays,
  shiftDay,
  calculatorPeople,
  studentRateRows,
  calculatorTap,
  knownGroupRate,
  configuredGroupRate,
  confirmedActivePeople,
  onlineActivity,
  monthLessons,
  shortName,
  isVariableIncome,
} from "./finance-painel-data.js";
const e = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const dateLabel = (d) => d.split("-").reverse().join("/");
function input(box, label, type = "text", value = "") {
  const l = e("label", null, "field"),
    n = e(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") n.type = type;
  n.value = value;
  n.setAttribute("aria-label", label);
  l.append(e("span", label), n);
  box.append(l);
  return n;
}
function select(box, label, items) {
  const l = e("label", null, "field"),
    n = e("select");
  n.setAttribute("aria-label", label);
  for (const [v, t] of items) {
    const o = e("option", t);
    o.value = v;
    n.append(o);
  }
  l.append(e("span", label), n);
  box.append(l);
  return n;
}
function button(text, fn, cls = "secondary") {
  const b = e("button", text, cls);
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
}
function stat(box, label, value) {
  const n = e("div", null, "fp-stat");
  n.append(e("small", label), e("strong", value));
  box.append(n);
}
function table(box, headers, rows) {
  const w = e("div", null, "table-wrap"),
    t = e("table"),
    h = e("tr");
  headers.forEach((v) => h.append(e("th", v)));
  t.append(h);
  for (const row of rows) {
    const r = e("tr");
    for (const v of row) {
      const c = e("td");
      if (v instanceof Node) c.append(v);
      else c.textContent = v;
      r.append(c);
    }
    t.append(r);
  }
  w.append(t);
  box.append(w);
}
const colors = { divafit: "#ef6428", leandro: "#314c67", leonardo: "#137e77" };
function donut(box, sums) {
  const sum = Object.values(sums).reduce((a, b) => a + b, 0),
    ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 240 240");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Participação no faturamento anual registrado");
  svg.classList.add("fp-donut");
  let offset = 0;
  for (const [k, v] of Object.entries(sums)) {
    const c = document.createElementNS(ns, "circle");
    for (const [a, b] of Object.entries({
      cx: 120,
      cy: 120,
      r: 88,
      fill: "none",
      stroke: sum ? colors[k] : "#e8e2df",
      "stroke-width": 35,
      pathLength: 100,
      "stroke-dasharray": sum ? (v / sum) * 100 + " " + (100 - (v / sum) * 100) : "100 0",
      "stroke-dashoffset": -offset,
      transform: "rotate(-90 120 120)",
    }))
      c.setAttribute(a, b);
    if (v || !sum) svg.append(c);
    offset += sum ? (v / sum) * 100 : 0;
    if (!sum) break;
  }
  const text = document.createElementNS(ns, "text");
  text.setAttribute("x", "120");
  text.setAttribute("y", "125");
  text.setAttribute("text-anchor", "middle");
  text.textContent = sum ? "100%" : "—";
  svg.append(text);
  box.append(svg);
  const legend = e("div", null, "fp-legend");
  for (const [k, v] of Object.entries(sums)) {
    const item = e("div"),
      dot = e("i");
    dot.style.background = colors[k];
    item.append(
      dot,
      e("span", FINANCE_NAMES[k].replace("Personal ", "")),
      e("strong", sum ? ((100 * v) / sum).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%" : "—"),
    );
    legend.append(item);
  }
  box.append(legend);
}
export function createFinanceWorkspace({ api, isAdmin, payments, notice, editPayment = () => {} }) {
  let year = Number(today().slice(0, 4)),
    month = today().slice(0, 7),
    day = today(),
    page = "home",
    tab = "agenda",
    category = null,
    data = null,
    catalog = null,
    generation = 0;
  let ip = [],
    starts = {},
    profiles = {};
  const cache = new Map(),
    home = () => {
      page = "home";
      category = null;
      tab = "agenda";
    };
  const clear = () => {
    generation++;
    data = null;
    catalog = null;
    cache.clear();
    home();
    document.querySelector("#family-finance")?.replaceChildren();
  };
  async function mount() {
    const box = document.querySelector("#family-finance");
    if (!box) return;
    if (!isAdmin()) return clear();
    const g = ++generation;
    box.replaceChildren(e("p", "Carregando…", "muted"));
    try {
      const [raw, c, book] = await Promise.all([api.financeWorkspace(year), api.financeCatalog(), api.personalBook?.()]);
      if (g !== generation || !isAdmin() || !box.isConnected) return;
      const d = book ? applyBook(raw, book) : raw;
      data = d;
      catalog = c;
      ip = (raw.entries ?? [])
        .filter((r) => r.source?.rotulo === "Faturamento Le&LeoFit" && r.status === "confirmado" && !r.archived)
        .map((r) => ({
          mes: r.day,
          transacoes: Number(r.source.transacoes || 0),
          bruto_cents: r.cents,
          liquido_cents: Number(r.source.liquido_cents ?? r.cents),
        }));
      profiles = Object.fromEntries((book?.rows ?? []).filter((r) => r.kind === "profile").map((r) => [r.code, r]));
      starts = Object.fromEntries(Object.values(profiles).map((r) => [r.code, r.start]));
      cache.set(year, d);
      if (page !== "home" && page !== "divafit" && Number(day.slice(0, 4)) !== year) {
        const other = await api.financeWorkspace(Number(day.slice(0, 4)));
        if (g !== generation || !isAdmin()) return;
        cache.set(Number(day.slice(0, 4)), other);
      }
      draw(box);
    } catch (err) {
      if (g === generation && isAdmin()) box.replaceChildren(e("p", "Não foi possível carregar: " + err.message));
    }
  }
  function redraw() {
    const box = document.querySelector("#family-finance");
    if (box && isAdmin() && data) draw(box);
  }
  function draw(box) {
    box.replaceChildren();
    box.className = "finance-painel";
    if (page !== "home") {
      const head = e("div", null, "fp-back");
      head.append(
        button("Voltar", () => {
          if (page === "divafit" && category) {
            category = null;
            redraw();
            return;
          }
          home();
          redraw();
        }),
        e("h2", FINANCE_NAMES[page]),
      );
      box.append(head);
    }
    if (page === "home") overview(box);
    else if (page === "divafit") online(box);
    else if (page === "familia") family(box);
    else personal(box);
  }
  function overview(box) {
    const heading = e("div", null, "fp-heading"),
      picker = e("div", null, "fp-year-picker"),
      badge = button(String(year), () => (picker.hidden = !picker.hidden), "fp-year");
    badge.setAttribute("aria-label", "Escolher ano");
    picker.hidden = true;
    const yi = input(picker, "Ano", "number", year);
    yi.min = "2000";
    yi.max = today().slice(0, 4);
    picker.append(
      button("Aplicar", () => {
        if (!yi.reportValidity()) return;
        year = Number(yi.value);
        month = year + month.slice(4);
        if (month > today().slice(0, 7)) month = today().slice(0, 7);
        mount();
      }),
    );
    heading.append(badge, picker);
    box.append(heading);
    const annual = annualRevenueToDate(data, payments(), year, today()),
      hero = e("section", null, "fp-hero"),
      plot = e("div", null, "fp-plot");
    donut(plot, annual.sums);
    const total = e("div", null, "fp-total");
    total.append(e("small", "Faturamento de " + year + " até agora"), e("strong", reais(annual.total)));
    total.title = "Aulas realizadas e vendas online confirmadas. Recebimentos de aulas não são somados novamente.";
    hero.append(plot, total);
    box.append(hero);
    const stats = annual,
      activity = onlineActivity(
        payments().filter((p) => p.paid_on <= today()),
        String(year),
      ),
      cards = e("div", null, "fp-source-cards");
    for (const key of ["divafit", "leandro", "leonardo"]) {
      const card = button(
        "",
        () => {
          page = key;
          day = month === today().slice(0, 7) ? today() : month + "-01";
          tab = "agenda";
          category = null;
          redraw();
        },
        "fp-source",
      );
      card.append(e("span", FINANCE_NAMES[key], "fp-source-name"), e("strong", reais(stats.sums[key])), e("small", "Acumulado de " + year));
      if (key === "divafit") card.append(e("small", activity.fresh + " alunos novos · " + activity.renewals + " renovações"));
      else card.append(e("small", stats.counts[key] + " aulas realizadas"));
      card.append(e("span", "↗", "fp-card-arrow"));
      cards.append(card);
    }
    box.append(cards);
    const fam = familySummary(data, payments(), month),
      famCard = button(
        "",
        () => {
          page = "familia";
          redraw();
        },
        "fp-source fp-family",
      );
    famCard.append(e("span", "Família", "fp-source-name"), e("strong", reais(fam.saldo)), e("span", "↗", "fp-card-arrow"));
    box.append(famCard);
    const months = e("section", null, "fp-months");
    for (const item of annualSeries(data, payments(), year)) {
      const b = button(
        "",
        () => {
          if (item.period > today().slice(0, 7)) return;
          month = item.period;
          redraw();
        },
        "fp-month" + (item.period === month ? " selected" : ""),
      );
      b.setAttribute("aria-label", item.name + " de " + year);
      b.append(e("span", item.name), e("strong", reais(item.total)));
      const bar = e("span", null, "fp-month-bar");
      for (const [k, v] of Object.entries(item.sums)) {
        const segment = e("i");
        segment.style.width = (item.total ? (100 * v) / item.total : 0) + "%";
        segment.style.background = colors[k];
        bar.append(segment);
      }
      b.append(bar);
      months.append(b);
    }
    box.append(months);
    if (Object.values(annual.pending).some(Boolean))
      box.append(e("small", "Há marcações da planilha para conferir; valores desconhecidos ficam fora do gráfico.", "muted"));
  }
  function monthNav(box) {
    const n = e("div", null, "fp-month-nav");
    n.append(
      button("‹", () => moveMonth(-1)),
      e("strong", MONTHS[Number(month.slice(5)) - 1] + " " + month.slice(0, 4)),
      button("›", () => moveMonth(1)),
    );
    n.lastElementChild.disabled = month >= today().slice(0, 7);
    box.append(n);
  }
  function moveMonth(n) {
    if (n > 0 && month >= today().slice(0, 7)) return;
    const d = new Date(month + "-01T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    month = d.toISOString().slice(0, 7);
    day = month + "-01";
    const y = Number(month.slice(0, 4));
    if (y !== year) {
      year = y;
      mount();
    } else redraw();
  }
  let costTab = "team";
  function online(box) {
    if (!data.book || (category && category !== "company")) {
      if (category === "catalog") category = null;
      return catalogView(box);
    }
    const book = data.book,
      annual = companySummary(book, String(year)),
      current = companySummary(book, month);
    dashboard(box, false, true);
    const panel = e("section", null, "panel pc-control"),
      actions = e("div", null, "costChoices"),
      slot = e("div");
    box.append(panel);
    panel.append(e("h3", "Custos da empresa"), actions);
    for (const [id, title, amt] of [
      ["team", "Elisângela", current.team],
      ["other", "Outros", current.total - current.team],
    ]) {
      const b = button(
        "",
        () => {
          costTab = id;
          redraw();
        },
        costTab === id ? "chosen" : "secondary",
      );
      b.append(e("span", title), e("strong", reais(amt)));
      actions.append(b);
    }
    const team = costTab === "team",
      paid = current.items.filter((r) => !r.pending && (r.group === "team") === team);
    panel.append(e("h4", (team ? "Elisângela" : "Outros") + " · " + MONTHS[Number(month.slice(5)) - 1]));
    if (paid.length)
      table(
        panel,
        ["Pagamento", team ? "Referência" : "Descrição", "Meio", "Valor"],
        paid.map((r) => [
          r.day ? dateLabel(r.day) : MONTHS[Number(r.month.slice(5)) - 1],
          team ? r.reference : r.name,
          { card: "Cartão", pix: "Pix", other: "Outro" }[r.method] || "Não informado",
          reais(r.cents),
        ]),
      );
    else panel.append(e("p", "Nenhum pagamento no mês."));
    panel.append(
      button(team ? "+ Pagamento" : "+ Outro custo", () =>
        edit({ id: crypto.randomUUID(), kind: "company", month, group: costTab, name: team ? "Elisângela" : "", method: "" }),
      ),
      slot,
    );
    if (team) {
      const history = e("details");
      history.append(e("summary", "Pagamentos do ano · " + reais(annual.team)));
      table(
        history,
        ["Pagamento", "Referência", "Valor"],
        annual.items
          .filter((x) => x.group === "team" && !x.pending)
          .sort((a, b) => a.month.localeCompare(b.month))
          .map((x) => [fmt(x.month), x.reference, reais(x.cents)]),
      );
      panel.append(history);
    }
    const stmt = e("section", null, "panel");
    box.append(stmt);
    stmt.append(e("h3", "Extrato · " + MONTHS[+month.slice(5) - 1]));
    const paidReport = ip.find((r) => r.mes.startsWith(month)),
      yearReport = ip.filter((r) => r.mes.startsWith(year + "-"));
    const detail = (r) => [
      fmt(r.mes.slice(0, 7)),
      r.transacoes,
      reais(r.bruto_cents),
      reais(r.bruto_cents - r.liquido_cents),
      reais(r.liquido_cents),
    ];
    const columns = ["Período", "Vendas", "Bruto", "Taxas", "Líquido"];
    if (paidReport) table(stmt, columns, [detail(paidReport)]);
    else stmt.append(e("p", "Período sem cobertura do relatório.", "pc-note"));
    stmt.append(e("p", "Consultoria online · a importação disponível reúne as vendas por mês, sem nomes dos pagadores. ", "pc-note"));
    if (yearReport.length) {
      const hist = e("details");
      hist.open = true;
      hist.append(e("summary", "InfinitePay · " + year));
      const total = (k) => yearReport.reduce((v, r) => v + r[k], 0);
      table(hist, columns, [
        ...yearReport.map(detail),
        [
          "Total",
          total("transacoes"),
          reais(total("bruto_cents")),
          reais(total("bruto_cents") - total("liquido_cents")),
          reais(total("liquido_cents")),
        ],
      ]);
      stmt.append(hist);
    }
    const individual = payments().filter(
      (p) => !p.archived && p.status === "Pago" && p.paid_on?.startsWith(month) && p.paid_on > reportCoverageEnd(data.entries),
    );
    if (individual.length)
      table(
        stmt,
        ["Data", "Quem pagou", "Referência", "Valor"],
        individual.map((p) => [
          dateLabel(p.paid_on),
          p.student_names || "A identificar",
          p.reference || p.plan,
          reais(p.import_data?.principal_cents ?? Math.round(p.amount * 100)),
        ]),
      );
    box.append(
      button("Catálogo e pagamentos", () => {
        category = "catalog";
        redraw();
      }),
    );
    function edit(r) {
      const form = e("form", null, "form-grid pc-edit");
      slot.replaceChildren(form);
      form.append(e("h3", companyLabels[r.group] + " · " + MONTHS[Number(r.month.slice(5)) - 1]));
      const date = input(form, "Data do pagamento", "date", r.day || (today().startsWith(r.month) ? today() : ""));
      date.required = true;
      date.min = r.month + "-01";
      date.max = new Date(Number(r.month.slice(0, 4)), Number(r.month.slice(5)), 0, 12).toISOString().slice(0, 10);
      const name = input(form, "Descrição", "text", r.name);
      name.maxLength = 100;
      name.required = true;
      const ref = team ? input(form, "Referência (meses pagos)", "text", "") : null;
      if (ref) ref.required = true;
      const method = select(form, "Forma de pagamento", [
        ["", "Selecione"],
        ["pix", "Pix"],
        ["card", "Cartão da empresa"],
        ["other", "Outro"],
      ]);
      method.required = true;
      method.value = r.pending ? "" : r.method;
      const amount = input(form, "Valor pago (R$)", "text", r.cents ? (r.cents / 100).toFixed(2).replace(".", ",") : "");
      amount.inputMode = "decimal";
      amount.required = true;
      const save = e("button", r.pending ? "Confirmar pagamento" : "Salvar pagamento", "primary"),
        msg = e("p");
      save.type = "submit";
      form.append(
        save,
        button("Cancelar", () => slot.replaceChildren()),
        msg,
      );
      amount.focus();
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        if (save.disabled) return;
        try {
          const cents = centavos(amount.value);
          if (!cents || !name.value.trim() || !date.value.startsWith(r.month) || !method.value)
            throw Error("Confira a data, o meio de pagamento e o valor.");
          const duplicate = annual.items.find(
            (x) => x.id !== r.id && x.month === r.month && x.cents === cents && x.group === r.group && (x.pending || x.day === date.value),
          );
          if (duplicate?.pending) throw Error("Há um valor igual no Excel. Use Conferir na lista abaixo.");
          if (duplicate && !confirm("Já existe um pagamento desta categoria com a mesma data e valor. É outro pagamento?")) return;
          save.disabled = true;
          await api.savePersonalRow(
            { ...r, reference: ref?.value, day: date.value, method: method.value, name: name.value.trim(), cents, pending: false },
            book.version,
          );
          month = r.month;
          day = date.value;
          await mount();
        } catch (err) {
          msg.textContent = err.message;
          save.disabled = false;
        }
      };
    }
  }
  function catalogView(box) {
    if (data.book && (!category || category === "company")) {
      const tabs = e("div", null, "fp-tabs");
      for (const [k, label] of [
        [null, "Receitas"],
        ["company", "Custos da empresa · CNPJ"],
      ])
        tabs.append(
          button(
            label,
            () => {
              category = k;
              redraw();
            },
            category === k ? "primary" : "secondary",
          ),
        );
      box.append(tabs);
      if (category === "company") return online(box);
    }
    monthNav(box);
    if (!category) {
      const totals = faturamento(data, payments(), month),
        metrics = e("div", null, "fp-stats");
      stat(metrics, "Faturamento do mês", reais(totals.sums.divafit));
      const act = onlineActivity(payments(), month);
      stat(metrics, "Alunos novos", act.fresh);
      stat(metrics, "Renovações", act.renewals);
      box.append(metrics);
      const products = e("div", null, "fp-product-grid");
      for (const [key, label] of [
        ["consultoria", "Consultoria Online"],
        ["desafio", "Desafio DIVAFIT"],
        ["ebooks", "E-books"],
        ["emagreciencia", "Emagreciência"],
        ["verao", "Verão sem lesão"],
      ]) {
        const b = button(
          "",
          () => {
            category = key;
            redraw();
          },
          "fp-product",
        );
        b.append(
          e("h3", label),
          e("small", (catalog.products ?? []).filter((p) => p.category === key).length + " oferta(s)"),
          e("span", "↗"),
        );
        products.append(b);
      }
      box.append(products);
      const integration = e("section", null, "panel fp-integration");
      integration.append(
        e("h3", "InfinitePay"),
        e("p", catalog.provider ? "Conta " + catalog.provider.handle + " · checkout integrado identificado" : "Conexão pendente"),
        e("small", "Pagamentos do checkout são confirmados pelo provedor. Extrato completo ainda não sincronizado."),
      );
      box.append(integration);
      return;
    }
    const names = {
      consultoria: "Consultoria Online",
      desafio: "Desafio DIVAFIT",
      ebooks: "E-books",
      emagreciencia: "Emagreciência",
      verao: "Verão sem lesão",
    };
    box.append(e("h3", names[category]));
    const grid = e("div", null, "fp-product-grid");
    for (const p of (catalog.products ?? []).filter((p) => p.category === category)) {
      const card = e("article", null, "panel fp-offer");
      card.append(e("h3", p.name), e("strong", p.price_cents == null ? "Preço a definir" : reais(p.price_cents)), e("p", p.duration));
      const ul = e("ul");
      for (const d of p.deliverables ?? []) ul.append(e("li", d));
      card.append(ul);
      if (p.notes) card.append(e("small", p.notes, "muted"));
      if (p.checkout_url) {
        const a = e("a", "Página de checkout");
        a.href = p.checkout_url;
        a.target = "_blank";
        a.rel = "noopener";
        card.append(a);
      }
      card.append(button("Editar", () => productEditor(box, p)));
      grid.append(card);
    }
    box.append(
      grid,
      button("Adicionar produto", () => productEditor(box, null)),
    );
  }
  function paymentList(box) {
    const details = e("details");
    details.append(e("summary", "Financeiro online"));
    table(
      details,
      ["Aluno / plano", "Valor", "Recebimento", "Situação", ""],
      payments()
        .filter((p) => p.paid_on?.startsWith(month) || p.status !== "Pago")
        .map((p) => [
          p.student_names || p.plan,
          p.amount == null ? "—" : reais(Math.round(Number(p.amount) * 100)),
          p.paid_on ? dateLabel(p.paid_on) : "—",
          p.status,
          button("Editar", () => editPayment(p.id)),
        ]),
    );
    details.append(button("Novo recebimento", () => editPayment(null)));
    box.append(details);
  }
  function productEditor(box, p) {
    const section = e("section", null, "panel fp-editor"),
      form = e("form", null, "form-grid");
    section.append(e("h3", p ? "Editar oferta" : "Nova oferta"));
    if (p?.checkout_plan)
      section.append(e("p", "Alterações ficam no catálogo para conferência. O checkout atual mantém o preço publicado.", "muted"));
    const name = input(form, "Nome", "text", p?.name ?? ""),
      duration = input(form, "Duração", "text", p?.duration ?? ""),
      price = input(form, "Preço (R$)", "text", p?.price_cents == null ? "" : String(p.price_cents / 100)),
      pix = input(form, "Pix (R$)", "text", p?.pix_cents == null ? "" : String(p.pix_cents / 100)),
      deliver = input(form, "Entregáveis — um por linha", "textarea", (p?.deliverables ?? []).join("\n")),
      notes = input(form, "Observações", "textarea", p?.notes ?? ""),
      url = input(form, "Checkout", "url", p?.checkout_url ?? "");
    name.required = true;
    const submit = e("button", "Salvar", "primary"),
      msg = e("p");
    submit.type = "submit";
    form.append(
      submit,
      button("Cancelar", () => redraw()),
      msg,
    );
    section.append(form);
    box.prepend(section);
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      submit.disabled = true;
      try {
        await api.financeProductSave({
          p_id: p?.id ?? null,
          p_version: p?.version ?? null,
          p_data: {
            name: name.value.trim(),
            category: p?.category ?? category,
            duration: duration.value,
            price_cents: price.value.trim() ? centavos(price.value) : null,
            pix_cents: pix.value.trim() ? centavos(pix.value) : null,
            deliverables: deliver.value
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            notes: notes.value,
            checkout_url: url.value.trim() || null,
          },
        });
        notice("Oferta salva para conferência.");
        await mount();
      } catch (err) {
        msg.textContent = err.message;
        submit.disabled = false;
      }
    });
  }
  let byMonth = false;
  function dashboard(box, family = false, corp = false) {
    const book = family ? null : personalView(data.book, page),
      colors = ["#ef6428", "#137e77", "#314c67", "#ec9970", "#7ba9b3", "#806452", "#a9b9af", "#b74b42"];
    const sum = (a) => a.reduce((s, x) => s + x.cents, 0);
    const periods = MONTHS.map((name, i) => {
      const key = year + "-" + String(i + 1).padStart(2, "0"),
        sums = faturamento(data, payments(), key).sums;
      if (corp) {
        const c = companySummary(data.book, key);
        return {
          name,
          key,
          income: sums.divafit,
          out: c.total,
          receipts: [{ name: "Consultoria online", cents: sums.divafit }],
          costs: c.items.filter((r) => !r.pending).map((r) => ({ ...r, area: r.group === "team" ? "Elisângela" : "Outros" })),
        };
      }
      if (family) {
        const f = familySummary(data, payments(), key),
          h = household(data.book, key, sums);
        return {
          name,
          key,
          income: f.entradas,
          out: f.saidas,
          receipts: ["Leandro", "Leonardo", "Vioralda"].map((name, j) => ({
            name,
            cents: f.sources[["leandro", "leonardo", "pension"][j]],
          })),
          costs: [
            ...Object.values(h.parts).flatMap((p) => p.home),
            ...f.items.map((x) => ({ name: x.note || x.category, cents: x.cents })),
          ],
          partial: !h.parts.leonardo.home.length || !h.parts.leandro.home.length || !h.pension,
        };
      }
      const costs = costsAt(book, key).filter((r) => !r.inCard),
        extra = book.rows.filter((r) => r.kind === "extra" && r.month === key);
      return {
        name,
        key,
        income: sums[page] + sum(extra),
        out: sum(costs),
        costs,
        receipts: [
          { name: "Aulas", cents: sums[page] },
          ...extra.map((r) => ({ ...r, name: r.id === "other" ? "Outras entradas" : r.name })),
        ],
        partial: !costs.length,
      };
    });
    const m = periods.find((p) => p.key === month),
      list = byMonth ? [m] : periods,
      all = list.flatMap((x) => x.costs),
      has = corp || all.length > 0,
      inc = list.reduce((s, r) => s + r.income, 0),
      out = sum(all);
    const root = e("section", null, "dash"),
      nav = e("div", null, "dnav"),
      tabs = e("div", null, "dtabs");
    for (const [mode, title] of [
      [false, "Ano " + year],
      [true, "Mês"],
    ])
      tabs.append(
        button(
          title,
          () => {
            byMonth = mode;
            redraw();
          },
          mode === byMonth ? "chosen" : "",
        ),
      );
    nav.append(tabs);
    if (!corp) monthNav(nav);
    root.append(nav);
    box.append(root);
    const metrics = e("div", null, "dmetrics");
    for (const [label, value, color] of [
      [family ? "Renda familiar" : "Receitas", inc, "#168268"],
      [family ? "Contas da casa" : "Despesas", has ? out : null, "#cf5046"],
      [family ? "Saldo parcial" : "Lucro", has ? inc - out : null, inc >= out ? "#168268" : "#cf5046"],
    ]) {
      const card = e("div", null, "dcard");
      card.style.borderBottomColor = value == null ? "#d4d9db" : color;
      card.append(e("span", label), e("b", value == null ? "A informar" : reais(value)));
      metrics.append(card);
    }
    if (!corp) root.append(metrics);
    const car = (r) =>
      /combust[ií]vel|gasolina|etanol|diesel/i.test(r.name)
        ? "Combustível"
        : /ipva/i.test(r.name)
          ? "IPVA"
          : /manuten[cç][aã]o|oficina|pneus|troca de [oó]leo/i.test(r.name)
            ? "Manutenção"
            : null;
    function ring(title, rows, key) {
      const map = new Map();
      for (const r of rows) {
        const k = key(r);
        if (k) map.set(k, (map.get(k) || 0) + r.cents);
      }
      const a = [...map].sort((a, b) => b[1] - a[1]),
        total = a.reduce((s, r) => s + r[1], 0),
        panel = e("div", null, "dpanel"),
        wrap = e("div", null, "dwrap"),
        pie = e("div", null, "dpie"),
        legend = e("div", null, "dlegend");
      panel.append(e("h3", title), wrap);
      wrap.append(pie, legend);
      let angle = 0;
      const stops = [];
      for (const [i, [label, v]] of a.entries()) {
        const color = colors[i % colors.length],
          pct = total ? (100 * v) / total : 0,
          line = e("div"),
          dot = e("i");
        dot.style.background = color;
        stops.push(color + " " + angle + "% " + (angle += pct) + "%");
        line.append(dot, e("span", label), e("b", pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%"), e("small", reais(v)));
        legend.append(line);
      }
      if (total) pie.style.background = "conic-gradient(" + stops.join(",") + ")";
      else legend.append(e("span", "Sem lançamentos no período."));
      return panel;
    }
    const chart = e("div", null, "dpanel"),
      bars = e("div", null, "dbars"),
      key = e("div", null, "dkey");
    key.append(e("span", "Receitas"), e("span", "Despesas"));
    chart.append(e("h3", byMonth ? m.name + " · " + year : "Evolução mensal"), key, bars);
    const max = Math.max(1, ...list.flatMap((r) => [r.income, r.out]));
    const read = e("div", null, "dread");
    function show(r) {
      read.textContent =
        r.name + "  ·  " + reais(r.income) + " em receitas  ·  " + (r.costs.length ? reais(r.out) + " em despesas" : "despesas pendentes");
    }
    for (const r of list) {
      const col = button(
        "",
        () => {
          if (!byMonth && r.key <= today().slice(0, 7)) {
            month = r.key;
            day = month + "-01";
            redraw();
          }
        },
        "dcol",
      );
      col.setAttribute("aria-label", r.name);
      col.onmouseenter = col.onfocus = () => show(r);
      col.onmouseleave = () => show(m);
      if (r === m) col.classList.add("dsel");
      for (const v of [r.income, r.out]) {
        const bar = e("i");
        bar.style.height = (Math.max(0, v) * 86) / max + "%";
        col.append(bar);
      }
      col.append(e("span", byMonth ? r.name : r.name.slice(0, 3)));
      bars.append(col);
    }
    show(m);
    chart.append(read);
    const grid = e("div", null, "dgrid");
    grid.append(
      chart,
      ring(
        family ? "Renda por pessoa" : "Origem das receitas",
        list.flatMap((r) => r.receipts),
        (r) => r.name,
      ),
      ring(family ? "Despesas da casa por conta" : "Despesas por categoria", all, (r) =>
        family
          ? r.name || "Outros"
          : r.area === "Casa"
            ? "Casa"
            : car(r)
              ? "Veículo"
              : /nubank|^c6$|cart[aã]o/i.test(r.name)
                ? "Cartão"
                : r.area === "Pessoal"
                  ? "Pessoais"
                  : r.area,
      ),
    );
    root.append(grid);
    if (list.some((x) => x.partial))
      root.append(
        e(
          "small",
          family
            ? "Saldo parcial. Confira os custos da casa do Leonardo e as receitas pendentes antes de fechar o período."
            : "Custos incompletos. O lucro depende dos lançamentos do período.",
          "dnote",
        ),
      );
    if (corp) {
      for (const period of [String(year), month]) {
        const total = faturamento(data, payments(), period).sums.divafit,
          cost = companySummary(data.book, period).total,
          group = e("div", null, "dmetrics");
        for (const [label, val, color] of [
          ["Receita", total, "#137e77"],
          ["Custos", cost, "#cf5046"],
          ["Lucro", total - cost, total >= cost ? "#137e77" : "#cf5046"],
        ]) {
          const card = e("div", null, "dcard");
          card.style.borderBottomColor = color;
          card.append(
            e("span", label + " · " + (period === month ? fmt(month) : period)),
            e(
              "b",
              !total && period === month && !ip.some((r) => r.mes.startsWith(month)) && label !== "Custos" ? "A conferir" : reais(val),
            ),
          );
          group.append(card);
        }
        root.append(group);
      }
      root.append(e("small", "Resultado parcial antes das taxas.", "pc-note"));
      monthNav(root);
      return;
    }
    // Investimentos (só o Leandro tem): pizza dividida em renda fixa e renda variável.
    if (!family && page === "leandro") {
      const assets = positions(book, year).filter((r) => r.cents > 0);
      if (assets.length) {
        const fixed = assets.filter((r) => !isVariableIncome(r.name)),
          variable = assets.filter((r) => isVariableIncome(r.name)),
          invest = e("div", null, "dvehicle"),
          fig = e("div", null, "dfig");
        for (const [label, rows] of [
          ["Renda fixa", fixed],
          ["Renda variável", variable],
          ["Total investido", assets],
        ]) {
          const item = e("div");
          item.append(e("span", label), e("b", reais(sum(rows))));
          fig.append(item);
        }
        invest.append(fig, ring("Investimentos", assets, (r) => (isVariableIncome(r.name) ? "Renda variável" : "Renda fixa")));
        root.append(invest);
      }
    }
  }
  function personalTop(box, annual, monthly) {
    const book = personalView(data.book, page),
      head = box.querySelector(".fp-back");
    const years = new Set([
      year,
      Number(today().slice(0, 4)),
      ...book.years,
      ...book.rows.filter((r) => r.kind !== "profile").map((r) => Number(r.month.slice(0, 4))),
    ]);
    for (const y of [...years].sort()) {
      const b = button(
        String(y),
        () => {
          year = y;
          month = y + month.slice(4);
          if (month > today().slice(0, 7)) month = today().slice(0, 7);
          day = month + "-01";
          mount();
        },
        "pc-year",
      );
      b.setAttribute("aria-pressed", String(y === year));
      head.append(b);
    }
    dashboard(box);
    const small = e("div", null, "pc-small");
    const assets = positions(book, year),
      open = button(
        "",
        () => {
          tab = tab === "assets" ? "agenda" : "assets";
          redraw();
        },
        "fp-stat pc-assets",
      );
    open.append(e("small", "Investimentos ↗"), e("strong", assets.length ? reais(assets.reduce((n, r) => n + r.cents, 0)) : "Sem saldo"));
    if (page === "leandro") {
      small.append(open);
      small.classList.add("pc-three");
    }
    stat(small, "Faturamento do mês", reais(monthly.sums[page]));
    const lessons = book.rows.filter((r) => r.kind === "lesson" && r.month.startsWith(String(year)));
    const current = lessons.filter((r) => r.month === month && !r.reason);
    const roster = book.rows.filter((r) => r.kind === "member");
    stat(
      small,
      "Alunos ativos",
      roster.length
        ? roster.filter((r) => !r.barter).length
        : lessons.length
          ? new Set(current.map((r) => r.name)).size
          : (confirmedActivePeople(catalog.contacts ?? [], page) ?? "A confirmar"),
    );
    box.append(small);
    if (lessons.length) {
      box.append(
        e(
          "small",
          "Parcial · " +
            monthly.counts.leonardo +
            " aulas conferidas no mês. " +
            annual.pending.leonardo +
            " registros no ano aguardam revisão. Os totais mensais antigos ficam separados.",
          "pc-note",
        ),
      );
      const detail = e("details");
      detail.append(e("summary", "Alunos e valores · " + MONTHS[Number(month.slice(5)) - 1]));
      table(
        detail,
        ["Nome", "Aulas", "Valor da aula", "Total"],
        current.map((r) => [r.name, r.count, reais(r.rate), reais(r.cents)]),
      );
      box.append(detail);
      const copies = book.rows.filter((r) => r.kind === "lesson_copy" && r.month.startsWith(String(year)));
      const sets = [
        ["Pendências", lessons.filter((r) => r.reason)],
        ["Conferidos pelas datas", lessons.filter((r) => r.audit === "recovered")],
        ["Repetições fora da soma", copies],
      ];
      for (const [title, records] of sets) {
        if (!records.length) continue;
        const check = e("details", null, "pc-audit");
        check.append(e("summary", title + " · " + records.length + " em " + year));
        const toolbar = e("div", null, "fp-tabs"),
          panel = e("div");
        const picker = select(toolbar, "Filtrar por mês", [
          ["", "Ano inteiro"],
          ...MONTHS.map((name, i) => [String(i + 1).padStart(2, "0"), name]),
        ]);
        function renderAudit() {
          const items = records
            .filter((r) => !picker.value || r.month.endsWith(picker.value))
            .sort((a, b) => a.month.localeCompare(b.month) || a.name.localeCompare(b.name));
          panel.replaceChildren();
          if (!items.length) panel.append(e("p", "Nenhum registro neste mês."));
          for (const r of items) {
            const card = e("article", null, "pc-audit-item");
            const original = Object.hasOwn(r, "originalCount") ? r.originalCount : r.count;
            const heading = MONTHS[Number(r.month.slice(5)) - 1] + " · " + r.name;
            card.append(e("strong", heading), e("small", "Conferência mensal"));
            card.append(e("p", r.reason || "As " + r.count + " datas confirmam o total pela tarifa histórica."));
            card.append(
              e(
                "small",
                "Aulas no resumo · " +
                  (original ?? "Sem valor válido") +
                  "  /  Tarifa · " +
                  reais(r.rate) +
                  "  /  Total · " +
                  reais(r.cents),
              ),
            );
            if (r.dates)
              card.append(
                e("small", r.dates.length ? "Dias marcados (" + r.dates.length + ") · " + r.dates.join(", ") : "Sem marcações nominais"),
              );
            panel.append(card);
          }
        }
        picker.addEventListener("change", renderAudit);
        renderAudit();
        check.append(toolbar, panel);
        box.append(check);
      }
    }
    if (book.rows.some((r) => r.kind === "review" && r.month.startsWith(String(year))))
      box.append(
        e(
          "small",
          "Parcial · Confira as despesas separadas em Controle. Investimentos de todos os titulares ficam fora da renda.",
          "pc-note",
        ),
      );
    if (tab === "assets") {
      const panel = e("section", null, "panel");
      box.append(panel);
      panel.append(e("h3", "Investimentos · saldos do ano"));
      table(
        panel,
        ["Investimento", "Titular", "Saldo", "Rendimento", ""],
        assets.map((r) => [
          r.name,
          r.owner,
          reais(r.cents),
          r.yield == null ? "Não informado" : reais(r.yield),
          button("Atualizar", () => editor(panel, r)),
        ]),
      );
    }
  }
  function editor(box, r) {
    box.querySelector(".pc-edit")?.remove();
    const f = e("form", null, "panel form-grid pc-edit"),
      asset = r.kind === "asset";
    const targetMonth = asset && month < r.month ? r.month : month;
    f.append(e("h3", (asset ? r.name : "Lançamento") + " · " + targetMonth.split("-").reverse().join("/")));
    // Cartão de crédito: só valor, banco e tipo.
    const card = r.kind === "cost" && /^(cartão de crédito|nubank|c6)$/i.test(r.name);
    const name = card
      ? select(f, "Banco", [
          ["C6", "C6"],
          ["Nubank", "Nubank"],
        ])
      : input(f, "Descrição", "text", r.name);
    if (card) name.value = /nubank/i.test(r.name) ? "Nubank" : "C6";
    name.required = true;
    if (!card) name.maxLength = 100;
    if (!card) name.readOnly = asset;
    const val = input(
      f,
      asset ? "Saldo atualizado (R$)" : "Valor (R$)",
      "text",
      r.cents == null ? "" : (r.cents / 100).toFixed(2).replace(".", ","),
    );
    val.inputMode = "decimal";
    val.required = true;
    let area, mode, gain, credit;
    if (r.kind === "cost") {
      if (!/^(cartão de crédito|nubank|c6)$/i.test(r.name)) {
        credit = input(f, "Foi no cartão de crédito", "checkbox");
        credit.checked = !!r.inCard;
        f.append(e("small", "Se marcado, o gasto aparece no controle e já está incluído na fatura."));
      }
      area = select(f, "Grupo", [
        ["Casa", "Casa"],
        ["Pessoal", "Pessoal"],
      ]);
      area.value = r.area || "Pessoal";
      if (card) area.closest("label").hidden = true;
      mode = select(f, "Tipo", [
        ["fixed", "Fixo · repetir até editar"],
        ["monthly", "Fixo · valor mensal"],
        ["variable", "Variável"],
      ]);
      mode.value = r.mode;
    }
    if (asset) gain = input(f, "Rendimento do mês (R$)", "text", r.yield == null || targetMonth !== r.month ? "" : String(r.yield / 100));
    const submit = e("button", "Salvar", "primary"),
      msg = e("p");
    submit.type = "submit";
    f.append(
      submit,
      button("Voltar", () => f.remove()),
      msg,
    );
    box.append(f);
    val.focus();
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      if (submit.disabled) return;
      try {
        const row = { ...r, person: page, name: name.value.trim(), month: targetMonth, cents: centavos(val.value) };
        if (!row.name) throw Error("Informe a descrição.");
        if (area) Object.assign(row, { area: area.value, mode: mode.value, inCard: !!credit?.checked });
        if (asset) row.yield = (gain.value.startsWith("-") ? -1 : 1) * centavos(gain.value.replace(/^-/, ""));
        submit.disabled = true;
        await api.savePersonalRow(row, data.book.version);
        await mount();
      } catch (err) {
        msg.textContent = err.message;
        submit.disabled = false;
      }
    };
  }
  function control(box, monthly) {
    const book = personalView(data.book, page),
      rows = book.rows.filter((r) => r.month === month),
      costs = costsAt(book, month);
    const section = e("section", null, "panel pc-control");
    box.append(section);
    if (
      page === "leonardo" &&
      book.rows.some((r) => r.kind === "incomeRule" && r.transfer) &&
      !rows.some((r) => r.kind === "extra" && r.locked && book.rows.some((rule) => rule.id === r.id && rule.transfer))
    )
      section.append(e("p", "Salário pendente para este período.", "pc-note"));
    const current = controlYear(book, year).monthly[Number(month.slice(5)) - 1];
    section.append(
      e("h3", "Controle · " + MONTHS[Number(month.slice(5)) - 1]),
      e(
        "p",
        "Entradas " +
          reais(monthly.sums[page] + current.extra) +
          " · Custos " +
          reais(current.costs) +
          " · Saldo " +
          reais(monthly.sums[page] + current.extra - current.costs),
      ),
    );
    const actions = e("div", null, "fp-tabs");
    section.append(actions);
    for (const [label, kind, name, mode] of [
      ["+ Custo", "cost", "", "variable"],
      ["Manutenção", "cost", "Manutenção", "variable"],
      ["Combustível", "cost", "Combustível", "variable"],
      ["Cartão de crédito", "cost", "Cartão de crédito", "monthly"],
      // Entradas avulsas só para o Leonardo (salário e Casa Vila Sul).
      ...(page === "leonardo" ? [["+ Entrada", "extra", "", "variable"]] : []),
    ]) {
      actions.append(button(label, () => editor(section, { id: crypto.randomUUID(), kind, name, mode, area: "Pessoal" })));
    }
    // Só aparece o que foi lançado: nada de linhas "fixas" vazias (Smart, C6, Nubank…) esperando valor.
    const areas = page === "leonardo" ? ["Casa", "Pessoal", "Outras entradas"] : ["Casa", "Pessoal"];
    for (const area of areas) {
      const list = area === "Outras entradas" ? rows.filter((r) => r.kind === "extra") : costs.filter((r) => r.area === area);
      if (!list.length) continue;
      section.append(e("h4", area + " · " + reais(list.filter((r) => !r.inCard).reduce((n, r) => n + r.cents, 0))));
      table(
        section,
        ["Descrição", "Tipo", "Valor", ""],
        list.map((r) => [
          r.name + (r.inCard ? " · na fatura" : ""),
          r.kind === "extra" ? "Entrada" : { fixed: "Fixo", monthly: "Fixo mensal", variable: "Variável" }[r.mode],
          r.cents == null ? "—" : reais(r.cents),
          r.locked ? "Fixa" : button(r.cents == null ? "Lançar" : "Editar", () => editor(section, r)),
        ]),
      );
    }
    if (!costs.length && !(page === "leonardo" && rows.some((r) => r.kind === "extra")))
      section.append(e("p", "Nada lançado neste mês ainda. Use os botões acima.", "muted"));
  }
  function personal(box) {
    const annual = faturamento(data, payments(), String(year)),
      monthly = faturamento(data, payments(), month),
      metrics = e("div", null, "fp-stats");
    const own = data.book;
    if (own) personalTop(box, annual, monthly);
    else {
      stat(metrics, "Renda de " + year, reais(annual.sums[page]));
      stat(metrics, "Alunos ativos", confirmedActivePeople(catalog.contacts ?? [], page) ?? "A confirmar");
      metrics.lastElementChild.title =
        "Pessoas confirmadas por Leandro. Modalidades, responsáveis pela cobrança e Laboral não são contados como alunos.";
      stat(metrics, "Aulas dadas no mês", monthly.counts[page]);
      stat(metrics, "Faturamento do mês", reais(monthly.sums[page]));
      box.append(metrics);
      monthNav(box);
    }
    const tabs = e("div", null, "fp-tabs");
    for (const [key, label] of [
      ["agenda", "Agenda"],
      ["alunos", "Alunos e valores"],
      ["fechamentos", own ? "Mensagens" : "Fechamentos"],
      ...(own ? [["controle", "Controle"]] : []),
      ["mes", "Mês"],
    ])
      tabs.append(
        button(
          label,
          () => {
            tab = key;
            redraw();
          },
          tab === key ? "primary" : "secondary",
        ),
      );
    box.append(tabs);
    if (page === "leonardo" && !data.book?.rows.some((r) => r.kind === "lesson") && !data.clients.some((c) => c.bucket === "leonardo"))
      box.append(e("p", "Aguardando a planilha do Leonardo. Os valores do Leandro não serão copiados.", "muted"));
    for (const note of reminders(page, month)) box.append(e("p", note, "alert"));
    if (own && tab === "controle") control(box, monthly);
    if (tab === "agenda") agenda(box);
    if (tab === "alunos") students(box);
    if (tab === "fechamentos") closings(box);
    if (tab === "mes") monthView(box);
  }
  // Aba "Mês": visão panorâmica do mês, no estilo da Agenda do Studio, com o nome de cada aluno no dia da aula.
  function monthView(box) {
    const panel = e("section", null, "panel fp-mes"),
      head = e("div", null, "fp-mes-head");
    head.append(
      button("‹", () => setDay(shiftDay(month + "-01", -1).slice(0, 7) + "-01"), "fp-mes-nav"),
      e("strong", MONTHS[Number(month.slice(5)) - 1] + " " + month.slice(0, 4)),
      button("›", () => setDay(shiftDay(month + "-28", 7).slice(0, 7) + "-01"), "fp-mes-nav"),
    );
    head.lastElementChild.disabled = month >= today().slice(0, 7);
    head.lastElementChild.setAttribute("aria-label", "Próximo mês");
    head.firstElementChild.setAttribute("aria-label", "Mês anterior");
    panel.append(head, e("p", "Quem teve aula em cada dia.", "muted"));
    const grid = page === "leandro" ? data.book?.rows.find((r) => r.kind === "reconciled" && r.month === month)?.grid : null,
      entries = [...cache.values()].flatMap((d) => d.entries ?? []),
      days = monthLessons({ entries, clients: data.clients ?? [], grid, bucket: page, month }),
      cal = e("div", null, "fp-mes-grid");
    for (const w of ["D", "S", "T", "Q", "Q", "S", "S"]) cal.append(e("span", w, "fp-mes-dow"));
    const first = new Date(month + "-01T12:00:00Z"),
      total = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    for (let i = 0; i < first.getUTCDay(); i++) cal.append(e("span", null, "fp-mes-empty"));
    let lessons = 0;
    for (let d = 1; d <= total; d++) {
      const date = month + "-" + String(d).padStart(2, "0"),
        names = days[d] ?? [],
        cell = button("", () => { tab = "agenda"; setDay(date); }, "fp-mes-day" + (date === today() ? " today" : "") + (names.length ? " has" : ""));
      cell.setAttribute("aria-label", dateLabel(date) + (names.length ? ": " + names.join(", ") : ": sem aulas"));
      cell.title = names.join(", ");
      cell.append(e("b", String(d)));
      const list = e("span", null, "fp-mes-names");
      for (const n of names) list.append(e("i", shortName(n)));
      cell.append(list);
      cal.append(cell);
      lessons += names.length;
    }
    panel.append(cal, e("small", lessons + " atendimentos no mês · toque no dia para abrir o Registro diário.", "muted"));
    box.append(panel);
  }
  async function setDay(next) {
    if (next.slice(0, 7) > today().slice(0, 7)) return;
    day = next;
    month = day.slice(0, 7);
    if (year !== Number(month.slice(0, 4))) {
      year = Number(month.slice(0, 4));
      return mount();
    }
    const y = Number(day.slice(0, 4));
    if (!cache.has(y)) {
      try {
        cache.set(y, await api.financeWorkspace(y));
      } catch (err) {
        notice(err.message, "error");
        return;
      }
    }
    redraw();
  }
  function agenda(box) {
    if (page === "leonardo") box.classList.add("fp-leonardo");
    if (page === "leonardo" && data.book?.rows.some((r) => r.kind === "lesson" && r.month === month))
      box.append(e("p", "Aulas da planilha já somadas por mês. A agenda mostra apenas novos registros diários."));
    const controls = e("div", null, "fp-week-heading");
    controls.append(
      button("‹ Semana", () => setDay(shiftDay(day, -7))),
      e("h3", "Registro diário"),
      button("Semana ›", () => setDay(shiftDay(day, 7))),
    );
    box.append(controls);
    const week = e("div", null, "fp-week"),
      calendarData = [...cache.values()].flatMap((d) => d.entries);
    // O Leonardo dá aula no sábado: a semana dele vai de segunda a sábado.
    if (page === "leonardo") week.classList.add("fp-week-6");
    for (const [i, date] of weekDays(day, page === "leonardo" ? 6 : 5).entries()) {
      const grid = page === "leandro" && data.book?.rows.find((r) => r.kind === "reconciled" && r.month === date.slice(0, 7))?.grid;
      const entries = grid
          ? grid.filter((r) => r.day === Number(date.slice(8)))
          : calendarData.filter((v) => v.bucket === page && v.day === date && v.kind === "aula" && v.status === "confirmado"),
        b = button("", () => setDay(date), "fp-day" + (date === day ? " selected" : ""));
      b.append(e("small", ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][i]), e("strong", date.slice(8)), e("small", entries.length + " aula(s)"));
      week.append(b);
    }
    box.append(week, e("h3", dateLabel(day)));
    const closed = page === "leandro" && data.book?.rows.find((r) => r.kind === "reconciled" && r.month === month);
    if (closed) {
      box.append(
        e(
          "p",
          "Fechamento do Excel · " + closed.count + " aulas · " + reais(closed.cents) + " · " + closed.grid.length + " marcações na grade.",
        ),
      );
      table(
        box,
        ["Dia", "Atendimento"],
        closed.grid.filter((r) => r.day === Number(day.slice(8))).map((r) => [dateLabel(day), r.label]),
      );
      return;
    }
    const form = e("form", null, "panel fp-calculator"),
      display = e("div", null, "fp-calc-display"),
      pad = e("div", null, "fp-calc-pad"),
      toolbar = e("div", null, "fp-calc-toolbar"),
      total = e("strong"),
      message = e("p", null, "muted");
    if (page === "leonardo") form.append(e("small", "Valores da aula de " + dateLabel(day), "pc-note"));
    form.dataset.financeCalculator = "true";
    display.setAttribute("aria-live", "polite");
    display.setAttribute("aria-label", "Atendimentos selecionados");
    let groups = [],
      tariffs = new Map(),
      joining = false,
      all = false,
      request = crypto.randomUUID(),
      busySave = false;
    const recorded = new Set(
      calendarData
        .filter((v) => v.bucket === page && v.day === day && v.kind === "aula" && v.status === "confirmado")
        .flatMap((v) => (v.source?.participants?.length ? v.source.participants : [v.client_id])),
    );
    const people = () => {
        const list = calculatorPeople(data, catalog.contacts ?? [], page, all);
        const service = data.clients.find((c) => c.bucket === page && /^laboral$/i.test(c.code));
        if (service) list.unshift({ ...service, label: service.name });
        return list;
      },
      label = (id) => people().find((p) => p.id === id)?.label || data.clients.find((c) => c.id === id)?.name || "Aluno";
    const plus = button(
      "+",
      () => {
        if (!groups.length) {
          message.textContent = "Toque no primeiro aluno antes do +.";
          return;
        }
        if (groups.at(-1).length === 3) {
          message.textContent = "O trio está completo. Toque em outro nome para uma nova aula.";
          return;
        }
        joining = !joining;
        drawCalc();
      },
      "fp-calc-plus",
    );
    plus.setAttribute("aria-label", "Adicionar pessoa à mesma aula");
    const save = e("button", "= Registrar", "primary fp-calc-save");
    save.type = "submit";
    function drawCalc() {
      display.replaceChildren();
      pad.replaceChildren();
      message.textContent = "";
      let sum = 0,
        ready = groups.length > 0;
      if (!groups.length) display.append(e("p", "Toque nos nomes de quem treinou.", "muted"));
      groups.forEach((members, index) => {
        const row = e("div", null, "fp-calc-row"),
          signature = [...members].sort().join("|");
        row.append(e("span", members.map(label).join(" + "), "fp-calc-names"));
        let client = members[0];
        if (members.length > 1) {
          client =
            tariffs.get(signature) ||
            configuredGroupRate(data, catalog.contacts ?? [], page, members, day) ||
            knownGroupRate(calendarData, members, day);
          const options = [
            ["", "Escolha a tarifa cadastrada"],
            ...data.clients
              .filter(
                (c) =>
                  c.bucket === page &&
                  (page !== "leonardo" || (!c.member && !c.code.startsWith("sheet-group-"))) &&
                  rateFor(data.rates, c.id, day) !== null,
              )
              .map((c) => [c.id, c.name + " · " + reais(rateFor(data.rates, c.id, day))]),
          ];
          if (page === "leonardo" && options.length === 1 && !client)
            message.textContent = "Tarifa do grupo pendente. Nenhum valor individual será usado.";
          else if (!configuredGroupRate(data, catalog.contacts ?? [], page, members, day)) {
            const choice = select(row, members.length === 2 ? "Tarifa da dupla" : "Tarifa do trio", options);
            choice.value = client || "";
            choice.addEventListener("change", () => {
              tariffs.set(signature, choice.value);
              drawCalc();
            });
          }
        }
        const value = data.barterIds?.has(client) ? 0 : client ? rateFor(data.rates, client, day) : null;
        if (value === null) ready = false;
        else sum += value;
        row.append(
          e(
            "strong",
            value === null
              ? page === "leonardo" && members.length === 1
                ? "Conferir em Alunos e valores"
                : "Escolher valor"
              : reais(value),
          ),
          button(
            "×",
            () => {
              groups.splice(index, 1);
              joining = false;
              drawCalc();
            },
            "fp-calc-remove",
          ),
        );
        row.lastElementChild.setAttribute("aria-label", "Remover " + members.map(label).join(" + "));
        display.append(row);
      });
      for (const person of people()) {
        const selected = groups.some((g) => g.includes(person.id)),
          key = button(
            person.label,
            () => {
              try {
                groups = calculatorTap(groups, person.id, joining);
                joining = false;
                drawCalc();
              } catch (err) {
                message.textContent = err.message;
              }
            },
            "fp-calc-key" + (selected ? " selected" : ""),
          );
        key.disabled = selected || recorded.has(person.id);
        key.setAttribute("aria-pressed", String(selected));
        if (recorded.has(person.id)) key.append(e("small", "Registrado"));
        else if (person.member?.barter)
          key.append(
            e(
              "small",
              person.member.referenceFrom && person.member.referenceFrom <= day
                ? "Permuta · " + reais(person.member.referenceCents)
                : "Permuta",
            ),
          );
        else if (page === "leonardo" && rateFor(data.rates, person.id, day) === null)
          key.append(
            e(
              "small",
              catalog.contacts?.some(
                (c) => c.bucket === page && c.source?.calculator?.tariffs?.["2"] && c.source.calculator.people.includes(person.code),
              )
                ? "Sem tarifa individual nesta data"
                : "Conferir valor",
            ),
          );
        else if (person.member) key.append(e("small", reais(rateFor(data.rates, person.id, day))));
        pad.append(key);
      }
      plus.classList.toggle("selected", joining);
      plus.setAttribute("aria-pressed", String(joining));
      total.textContent = reais(sum);
      save.disabled = !ready || joining || day > today() || busySave;
      if (joining) message.textContent = "Agora toque em quem treinou junto.";
    }
    toolbar.append(
      button(
        "C",
        () => {
          groups = [];
          tariffs.clear();
          joining = false;
          request = crypto.randomUUID();
          drawCalc();
        },
        "secondary",
      ),
      button(
        "⌫",
        () => {
          if (joining) joining = false;
          else if (groups.length) {
            groups.at(-1).pop();
            if (!groups.at(-1).length) groups.pop();
          }
          drawCalc();
        },
        "secondary",
      ),
      plus,
      total,
      save,
    );
    toolbar.firstElementChild.setAttribute("aria-label", "Limpar seleção");
    toolbar.children[1].setAttribute("aria-label", "Desfazer último aluno");
    const services = e("details");
    services.append(e("summary", "Outros atendimentos"));
    for (const c of data.clients.filter((c) => c.bucket === page && /^laboral$/i.test(c.code) && rateFor(data.rates, c.id, day) !== null)) {
      const b = button(c.name, () => {
        try {
          groups = calculatorTap(groups, c.id);
          joining = false;
          drawCalc();
        } catch (err) {
          message.textContent = err.message;
        }
      });
      services.append(b);
    }
    const more = button(
      "Outros nomes da planilha",
      () => {
        all = !all;
        more.textContent = all ? "Lista atual da planilha" : "Outros nomes da planilha";
        drawCalc();
      },
      "text-button",
    );
    if (page === "leonardo") {
      form.append(e("h3", "Calculadora · " + people().length + " nomes"));
      if (people().some((c) => c.member?.barter)) form.append(e("small", "Permuta conta aula sem somar ao faturamento."));
      for (const contact of catalog.contacts ?? []) {
        const rule = contact.source?.calculator,
          code = rule?.tariffs?.["2"];
        if (contact.bucket !== page || !rule?.active || !code?.startsWith("sheet-group-")) continue;
        const pair = data.clients.find((c) => c.bucket === page && c.code === code);
        const price = pair ? rateFor(data.rates, pair.id, day) : null;
        if (price !== null)
          form.append(
            e(
              "p",
              rule.people.map((x) => people().find((c) => c.code === x)?.label).join(" + ") +
                " · " +
                reais(price) +
                " pela dupla. Use o botão + entre os nomes.",
              "pc-note",
            ),
          );
      }
      more.hidden = !data.clients.some(
        (c) => c.bucket === page && !c.code.startsWith("sheet-person-") && !c.code.startsWith("sheet-group-"),
      );
    }
    form.append(display, message, pad, more, toolbar);
    box.append(form);
    drawCalc();
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (save.disabled || busySave) return;
      busySave = true;
      save.disabled = true;
      const items = groups.map((members) => ({
        client_id:
          members.length === 1
            ? members[0]
            : tariffs.get([...members].sort().join("|")) ||
              configuredGroupRate(data, catalog.contacts ?? [], page, members, day) ||
              knownGroupRate(calendarData, members, day),
        participants: members,
        note: members.length > 1 ? "Atendimento em grupo: " + members.map(label).join(" + ") : "",
      }));
      const savedDay = day,
        savedPage = page;
      try {
        await api.financeClassesRegister({ p_request: request, p_bucket: page, p_day: day, p_items: items });
        cache.clear();
        notice("Atendimentos registrados em " + dateLabel(savedDay) + ".");
        if (page === savedPage && day === savedDay && tab === "agenda" && form.isConnected) {
          day = shiftDay(savedDay, 1);
          if (day.slice(0, 7) > today().slice(0, 7)) day = savedDay;
          month = day.slice(0, 7);
          year = Number(day.slice(0, 4));
        }
        if (isAdmin()) await mount();
      } catch (err) {
        busySave = false;
        message.textContent = err.message;
        drawCalc();
        message.textContent = err.message;
      }
    });
    const records = calendarData.filter(
      (v) => v.bucket === page && v.day === day && v.kind === "aula" && !v.archived && v.status !== "cancelado",
    );
    if (records.length)
      table(
        box,
        ["Atendimento", "Valor", "Situação", ""],
        records.map((v) => [
          v.source?.participants?.length
            ? v.source.participants.map(label).join(" + ")
            : data.clients.find((c) => c.id === v.client_id)?.name || "Modalidade",
          reais(v.cents),
          v.status === "a_revisar" ? "A conferir" : v.status,
          button("Cancelar", async () => {
            if (!confirm("Cancelar este registro, preservando o histórico?")) return;
            try {
              await api.financeEntryCancel({ p_id: v.id, p_version: v.version });
              cache.clear();
              await mount();
            } catch (err) {
              notice(err.message, "error");
            }
          }),
        ]),
      );
  }
  function students(box) {
    const priceDay = page === "leonardo" ? day : today();
    const rows = studentRateRows(data, catalog.contacts ?? [], page, priceDay),
      slot = e("div"),
      section = e("section", null, "panel");
    box.append(section);
    section.append(e("h3", "Alunos e valores"), slot);
    if (page === "leonardo")
      section.append(
        e("h4", "Valores para a agenda de " + dateLabel(priceDay)),
        e("p", "O reajuste vale para novos registros a partir da data escolhida. Aulas já salvas mantêm o valor original.", "pc-note"),
        e("p", "Informe a data de início de cada aluno para ativar os avisos.", "pc-note"),
      );
    function editRate(c) {
      const f = e("form", null, "panel form-grid pc-edit");
      slot.replaceChildren(f);
      f.append(e("h3", "Reajustar · " + c.label));
      const v = input(f, "Novo valor da aula (R$)"),
        d = input(f, "Válido a partir de", "date", priceDay),
        b = e("button", "Salvar reajuste", "primary"),
        msg = e("p");
      if (page === "leonardo") {
        const help = e("p", null, "pc-note");
        f.append(help);
        d.onchange = () => {
          const next = data.rates
            .filter((r) => r.client_id === c.id && r.starts_on > d.value)
            .sort((a, b) => a.starts_on.localeCompare(b.starts_on))[0];
          help.textContent = !d.value
            ? "Selecione a vigência."
            : d.value > priceDay
              ? "A agenda de " + dateLabel(priceDay) + " continuará com o valor anterior."
              : next
                ? "Há outra tarifa a partir de " + dateLabel(next.starts_on) + "."
                : "A calculadora usará este valor a partir de " + dateLabel(d.value) + ".";
        };
        d.onchange();
      }
      v.required = d.required = true;
      v.inputMode = "decimal";
      b.type = "submit";
      f.append(
        b,
        button("Cancelar", () => slot.replaceChildren()),
        msg,
      );
      f.scrollIntoView({ block: "center" });
      v.focus({ preventScroll: true });
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        b.disabled = true;
        try {
          const cents = centavos(v.value);
          if (!cents) throw Error("Informe um valor positivo.");
          if (data.rates.some((r) => r.client_id === c.id && r.starts_on === d.value))
            throw Error("Já existe uma tarifa nessa data. Escolha outra vigência.");
          await api.financeRateSave({ p_client: c.id, p_day: d.value, p_cents: cents });
          await mount();
          notice(
            page === "leonardo"
              ? "Reajuste salvo a partir de " +
                  dateLabel(d.value) +
                  ". Agenda de " +
                  dateLabel(priceDay) +
                  " · " +
                  reais(rateFor(data.rates, c.id, priceDay))
              : "Reajuste salvo.",
          );
        } catch (err) {
          msg.textContent = err.message;
          b.disabled = false;
        }
      };
    }
    const add = e("details");
    add.append(e("summary", "Cadastrar aluno / modalidade"));
    const f = e("form", null, "form-grid"),
      n = input(f, "Nome"),
      c = input(f, "Código da modalidade"),
      v = input(f, "Valor da aula (R$)"),
      d = input(f, "Início da tarifa", "date", today()),
      b = e("button", "Cadastrar", "primary"),
      msg = e("p");
    b.type = "submit";
    f.append(b, msg);
    add.append(f);
    section.append(add);
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      b.disabled = true;
      try {
        await api.financeClientCreate({
          p_bucket: page,
          p_name: n.value.trim(),
          p_code: c.value.trim(),
          p_cents: centavos(v.value),
          p_starts_on: d.value,
        });
        await mount();
      } catch (err) {
        msg.textContent = err.message;
        b.disabled = false;
      }
    });
    const grid = e("div", null, "studentGrid");
    section.append(grid);
    const alerts = e("details");
    alerts.append(e("summary", "Calendário de avisos"));
    const period = input(alerts, "Mês das aulas cobradas", "month", month),
      result = e("p");
    alerts.append(result);
    period.onchange = () => {
      if (period.value) result.textContent = reminders(page, period.value).join(" • ") || "Nenhum aviso com as datas cadastradas.";
    };
    period.onchange();
    section.insertBefore(alerts, grid);
    for (const c of rows) {
      const k = c.code,
        card = e("article", null, "person"),
        barter = data.barterIds.has(c.id);
      card.append(e("b", c.label), e("strong", barter ? "Permuta" : reais(rateFor(data.rates, c.id, priceDay))));
      if (barter) {
        const start = input(card, "Início", "date", starts[k] || "");
        start.onchange = () => {
          saveStart(c, start);
        };
        card.append(e("small", "Sem cobrança ou aviso de reajuste."));
      }
      if (!barter) {
        card.append(button("Reajustar", () => editRate(c)));
        const next = data.rates
          .filter((x) => x.client_id === c.id && x.starts_on > priceDay)
          .sort((a, b) => a.starts_on.localeCompare(b.starts_on))[0];
        if (next) card.append(e("small", reais(next.cents) + " a partir de " + dateLabel(next.starts_on)));
        if (c.kind !== "grupo") {
          const start = input(card, "Início", "date", starts[k] || "");
          start.max = today();
          start.onchange = () => {
            saveStart(c, start);
          };
          if (!starts[k]) card.append(e("small", "Data pendente"));
          else {
            const a = nextReview(k, month);
            card.append(e("small", a.info));
          }
        }
      }
      grid.append(card);
    }
  }
  function family(box) {
    const m = familySummary(data, payments(), month),
      y = familySummary(data, payments(), String(year)),
      metrics = e("div", null, "fp-stats");
    if (data.book) dashboard(box, true);
    else {
      const top = e("div", null, "pc-top pc-three");
      stat(top, "Renda familiar · " + year, reais(y.entradas));
      stat(top, "Saídas · " + year, reais(y.saidas));
      stat(top, "Saldo · " + year, reais(y.saldo));
      box.append(top);
      monthNav(box);
      metrics.className = "pc-small pc-three";
      stat(metrics, "Entrou no mês", reais(m.entradas));
      stat(metrics, "Saiu no mês", reais(m.saidas));
      stat(metrics, "Saldo do mês", reais(m.saldo));
      box.append(metrics);
    }
    const form = e("form", null, "panel form-grid fp-expense");
    form.append(e("h3", "Lançar gasto"));
    const d = input(form, "Data", "date", month === today().slice(0, 7) ? today() : month + "-01"),
      v = input(form, "Valor (R$)"),
      cat = select(
        form,
        "Categoria",
        EXPENSE_CATEGORIES.map((c) => [c, c]),
      ),
      note = input(form, "Descrição (ex.: aluguel, mercado do mês)");
    v.required = true;
    v.inputMode = "decimal";
    d.required = true;
    const submit = e("button", "Lançar gasto", "primary"),
      msg = e("p");
    submit.type = "submit";
    form.append(submit, msg);
    box.append(form);
    let request = crypto.randomUUID();
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      msg.textContent = "";
      let cents;
      try {
        cents = centavos(v.value);
        if (!cents) throw Error("Informe um valor maior que zero.");
      } catch (err) {
        msg.textContent = err.message;
        return;
      }
      submit.disabled = true;
      submit.textContent = "Lançando…";
      try {
        await api.financeExpenseCreate({
          p_request_id: request,
          p_day: d.value,
          p_cents: cents,
          p_category: cat.value,
          p_note: note.value.trim(),
        });
        request = crypto.randomUUID();
        cache.clear();
        notice("Gasto lançado.");
        month = d.value.slice(0, 7);
        if (Number(month.slice(0, 4)) !== year) year = Number(month.slice(0, 4));
        await mount();
      } catch (err) {
        msg.textContent = err.message;
        submit.disabled = false;
        submit.textContent = "Lançar gasto";
      }
    });
    const list = e("details");
    list.open = m.items.length > 0;
    list.append(e("summary", "Gastos de " + MONTHS[Number(month.slice(5)) - 1].toLowerCase() + " (" + m.items.length + ")"));
    table(
      list,
      ["Data", "Categoria", "Descrição", "Valor", ""],
      m.items.map((x) => [
        dateLabel(x.day),
        x.category || "Outros",
        x.note || "—",
        reais(x.cents),
        button("Cancelar", async () => {
          if (!confirm("Cancelar este gasto, preservando o histórico?")) return;
          try {
            await api.financeEntryCancel({ p_id: x.id, p_version: x.version });
            cache.clear();
            await mount();
          } catch (err) {
            notice(err.message, "error");
          }
        }),
      ]),
    );
    box.append(list);
    const yearBox = e("details");
    yearBox.append(e("summary", "Mês a mês em " + year));
    table(
      yearBox,
      ["Mês", "Entrou", "Saiu", "Saldo"],
      familySeries(data, payments(), year).map((r) => [r.name, reais(r.entradas), reais(r.saidas), reais(r.saldo)]),
    );
    box.append(yearBox);
  }
  async function closings(box) {
    const g = generation,
      bucket = page,
      content = e("div");
    content.append(e("p", "Preparando fechamentos…"));
    box.append(content);
    try {
      const list = await api.financeClosings(month + "-01");
      if (g !== generation || page !== bucket || tab !== "fechamentos" || !isAdmin() || !content.isConnected) return;
      content.replaceChildren(e("p", "Fechamentos para conferir e aprovar. Envio pelo WhatsApp não está ativado.", "muted"));
      for (const row of list.filter((r) => r.bucket === bucket && r.snapshot.rows?.length)) {
        const card = e("article", null, "panel"),
          text = e("textarea");
        text.readOnly = true;
        text.value = closingText(row);
        const people = new Set(row.snapshot.rows.flatMap((r) => r.people || []).map((x) => x.name));
        people.add(row.snapshot.contact);
        const relevant = Object.keys(starts)
          .filter((k) => profiles[k].person === page && !dataBarter(k))
          .filter((k) => people.has(data.clients.find((c) => c.code === k)?.name) || people.has(k))
          .filter((k) => nextReview(k, month).alert);
        if (relevant.length) {
          const note = input(card, "Aviso de reajuste aprovado para esta cobrança", "textarea", "");
          const update = () => {
            text.value = closingText(row) + (note.value.trim() ? "\n" + note.value.trim() : "");
          };
          note.oninput = update;
          card.append(e("p", "Reajuste previsto para " + fmt(shift(month, 2)) + ". Inclua o texto aprovado antes de copiar.", "alert"));
        }
        text.rows = Math.max(7, text.value.split("\n").length + 1);
        text.setAttribute("aria-label", "Mensagem para " + row.snapshot.contact);
        card.append(
          e(
            "h3",
            (() => {
              const c = catalog.contacts.find((c) => c.id === row.contact_id),
                rule = c?.source?.calculator;
              return rule?.bill_to && month >= rule.starts_on.slice(0, 7) ? rule.bill_to : row.snapshot.contact;
            })(),
          ),
          text,
        );
        if (row.snapshot.unknown || closingDetails(row.snapshot).unresolved)
          card.append(e("p", "Há marcações sem valor confirmado. Confira antes de aprovar."));
        card.append(
          copyDraft(text),
          button(row.status === "aprovado" ? "Aprovado" : "Aprovar texto", async () => {
            try {
              if (row.snapshot.unknown || closingDetails(row.snapshot).unresolved)
                throw Error("Confira os valores e os participantes antes de aprovar.");
              await api.financeClosingApprove({ p_id: row.id, p_version: row.version });
              await mount();
            } catch (err) {
              notice(err.message, "error");
            }
          }),
        );
        const contact = catalog.contacts.find((c) => c.id === row.contact_id);
        if (contact) card.append(button("Personalizar tratamento", () => contactEditor(box, contact)));
        content.append(card);
      }
      if (!list.some((r) => r.bucket === bucket && r.snapshot.rows?.length)) content.append(e("p", "Sem aulas para fechamento neste mês."));
    } catch (err) {
      content.replaceChildren(e("p", err.message));
    }
  }
  function contactEditor(box, c) {
    const f = e("form", null, "panel form-grid"),
      address = input(f, "Tratamento personalizado", "text", c.address),
      closing = input(f, "Despedida", "textarea", c.closing),
      template = input(f, "Modelo da mensagem", "textarea", c.template),
      b = e("button", "Salvar", "primary"),
      msg = e("p");
    b.type = "submit";
    f.append(
      b,
      button("Cancelar", () => redraw()),
      msg,
    );
    box.prepend(f);
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      b.disabled = true;
      try {
        await api.financeContactSave({
          p_id: c.id,
          p_version: c.version,
          p_address: address.value,
          p_closing: closing.value,
          p_template: template.value,
        });
        await mount();
      } catch (err) {
        msg.textContent = err.message;
        b.disabled = false;
      }
    });
  }
  function shift(m, n) {
    const [y, k] = m.split("-").map(Number);
    return new Date(Date.UTC(y, k - 1 + n, 1)).toISOString().slice(0, 7);
  }
  const fmt = (m) => MONTHS[+m.slice(5) - 1] + "/" + m.slice(0, 4);
  async function saveStart(c, input) {
    if (!input.value || !input.reportValidity()) return;
    input.disabled = true;
    try {
      await api.savePersonalRow({ kind: "profile", person: page, code: c.code, start: input.value }, data.book.version);
      await mount();
      notice("Início salvo.");
    } catch (err) {
      input.disabled = false;
      input.value = starts[c.code] || "";
      notice(err.message, "error");
    }
  }
  function nextReview(k, billing) {
    const p = profiles[k];
    let due = p.first || shift(p.start.slice(0, 7), 12);
    while (due < shift(billing, 2)) due = shift(due, 12);
    return {
      due,
      alert: shift(due, -2) === billing && p.notified !== due,
      info:
        (p.notified ? "Aviso dado · " + fmt(p.notified) + " • " : "") +
        "Cobrança de " +
        fmt(shift(due, -2)) +
        " · avisar em " +
        fmt(shift(due, -1)) +
        " · reajuste em " +
        fmt(due),
    };
  }
  function dataBarter(k) {
    return data.barterIds?.has(data.clients.find((c) => c.code === k)?.id);
  }
  function reminders(page, month) {
    const groups = new Map();
    for (const k in starts) {
      if (dataBarter(k)) continue;
      if (profiles[k].person !== page) continue;
      const a = nextReview(k, month);
      if (!a.alert) continue;
      const label = data.clients.find((c) => c.code === k)?.name || k;
      groups.set(a.due, [...(groups.get(a.due) || []), label]);
    }
    return [...groups].map(
      ([due, names]) =>
        names.join(", ") + " · avisar em " + fmt(shift(due, -1)) + " com a cobrança de " + fmt(month) + " · reajuste em " + fmt(due),
    );
  }
  function copyDraft(text) {
    const b = button("Copiar", async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(text.value);
        ok = true;
      } catch {
        text.focus();
        text.select();
        text.setSelectionRange(0, text.value.length);
        try {
          ok = document.execCommand("copy");
        } catch {}
      }
      b.textContent = ok ? "Copiado" : "Texto selecionado · copie manualmente";
      if (ok) setTimeout(() => (b.textContent = "Copiar"), 3500);
    });
    b.setAttribute("aria-live", "polite");
    return b;
  }

  return { mount, clear, home };
}
