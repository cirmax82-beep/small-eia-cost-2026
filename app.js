(() => {
  "use strict";

  const STORAGE_KEY = "small-eia-cost-estimator-2026-v4-basic-1survey-landscape";
  const $ = (id) => document.getElementById(id);
  const fmt = new Intl.NumberFormat("ko-KR");
  const fmt2 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

  const defaultState = () => ({
    version: 1,
    project: {
      name: "",
      area: 10000,
      strategic: "아니오",
      eco: "아니오",
      landscape: "아니오",
      health: "아니오",
      tmdl: "아니오",
      floraCount: 1,
      constructionCost: ""
    },
    rates: {
      assessor: 456237,
      special: 362012,
      advanced: 323993,
      intermediate: 272129,
      junior: 246584,
      overheadRate: 1.1,
      techRate: 0.2,
      vatRate: 0.1,
      roundUnit: 1
    },
    manualSelections: {
      "Ⅶ.2.3": "아니오",
      "Ⅶ.2.4": "아니오",
      "Ⅶ.3.2": "아니오",
      "Ⅶ.3.3": "아니오",
      "Ⅶ.4.2": "아니오",
      "Ⅶ.5.3": "아니오",
      "Ⅶ.5.4": "예",
      "Ⅶ.5.5": "아니오",
      "Ⅶ.5.6": "아니오",
      "Ⅶ.5.7": "아니오",
      "Ⅶ.6.1": "아니오",
      "Ⅶ.6.2": "아니오",
      "Ⅶ.6.3": "아니오"
    },
    expenses: structuredClone(window.DEFAULT_EXPENSES)
  });

  let state = loadState();
  let result = null;

  function structuredMerge(base, loaded) {
    return {
      ...base,
      ...loaded,
      project: { ...base.project, ...(loaded?.project || {}) },
      rates: { ...base.rates, ...(loaded?.rates || {}) },
      manualSelections: loaded && Object.prototype.hasOwnProperty.call(loaded, "manualSelections")
        ? { ...(loaded.manualSelections || {}) }
        : { ...(base.manualSelections || {}) },
      expenses: Array.isArray(loaded?.expenses) ? loaded.expenses : base.expenses
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? structuredMerge(defaultState(), JSON.parse(saved)) : defaultState();
    } catch {
      return defaultState();
    }
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* local file privacy mode */ }
  }

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    }[char]));
  }

  function money(value) { return `${fmt.format(Math.round(Number(value) || 0))}원`; }
  function number(value) { return fmt.format(Math.round(Number(value) || 0)); }
  function dec(value) { return fmt2.format(Number(value) || 0); }

  function setTab(name) {
    document.querySelectorAll(".tab-button").forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === name);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${name}`);
    });
    $("detailSummary").classList.toggle("hidden", name === "simple");
    $("detailBasisBanner").classList.toggle("hidden", name === "simple");
    if (name !== "simple") refresh({ work: name === "work", expenses: name === "expense" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function syncInputs() {
    $("simpleArea").value = state.project.area;
    $("projectName").value = state.project.name;
    $("area").value = state.project.area;
    $("constructionCost").value = state.project.constructionCost;
    $("strategic").value = state.project.strategic;
    $("floraCount").value = state.project.floraCount;
    $("eco").value = state.project.eco;
    $("landscape").value = state.project.landscape;
    $("health").value = state.project.health;
    $("tmdl").value = state.project.tmdl;

    $("rateAssessor").value = state.rates.assessor;
    $("rateSpecial").value = state.rates.special;
    $("rateAdvanced").value = state.rates.advanced;
    $("rateIntermediate").value = state.rates.intermediate;
    $("rateJunior").value = state.rates.junior;
    $("overheadRate").value = CalcCore.round(state.rates.overheadRate * 100, 2);
    $("techRate").value = CalcCore.round(state.rates.techRate * 100, 2);
    $("vatRate").value = CalcCore.round(state.rates.vatRate * 100, 2);
    $("roundUnit").value = String(state.rates.roundUnit);
  }

  function bindValue(id, target, key, transform = (v) => v, workChanges = true) {
    const input = $(id);
    const eventName = input.tagName === "SELECT" ? "change" : "input";
    input.addEventListener(eventName, () => {
      state[target][key] = transform(input.value);
      refresh({ work: workChanges, expenses: false });
    });
  }

  function bindInputs() {
    $("simpleArea").addEventListener("input", () => {
      state.project.area = Number($("simpleArea").value);
      $("area").value = $("simpleArea").value;
      refresh({ work: true, expenses: false });
    });
    bindValue("projectName", "project", "name", String, false);
    bindValue("area", "project", "area", (v) => {
      $("simpleArea").value = v;
      return Number(v);
    }, true);
    bindValue("constructionCost", "project", "constructionCost", (v) => v === "" ? "" : Number(v), false);
    bindValue("strategic", "project", "strategic", String, true);
    bindValue("floraCount", "project", "floraCount", (v) => Number(v), true);
    bindValue("eco", "project", "eco", String, true);
    bindValue("landscape", "project", "landscape", String, true);
    bindValue("health", "project", "health", String, true);
    bindValue("tmdl", "project", "tmdl", String, true);

    bindValue("rateAssessor", "rates", "assessor", Number, true);
    bindValue("rateSpecial", "rates", "special", Number, true);
    bindValue("rateAdvanced", "rates", "advanced", Number, true);
    bindValue("rateIntermediate", "rates", "intermediate", Number, true);
    bindValue("rateJunior", "rates", "junior", Number, true);
    bindValue("overheadRate", "rates", "overheadRate", (v) => Number(v) / 100, false);
    bindValue("techRate", "rates", "techRate", (v) => Number(v) / 100, false);
    bindValue("vatRate", "rates", "vatRate", (v) => Number(v) / 100, false);
    bindValue("roundUnit", "rates", "roundUnit", Number, true);
  }

  function renderSimple() {
    const area = Math.max(0, Number($("simpleArea").value) || 0);
    const simpleState = structuredClone(state);
    simpleState.project.area = area;
    const simpleResult = CalcCore.calculate(simpleState, window.WORK_ITEMS);
    const valid = area > 0;
    const differences = getDetailDifferences(simpleResult);
    const base = defaultState();

    const rateKeys = ["assessor", "special", "advanced", "intermediate", "junior", "overheadRate", "techRate", "vatRate", "roundUnit"];
    const ratesChanged = rateKeys.some((key) => Number(state.rates[key]) !== Number(base.rates[key]));
    const selectionCodes = new Set([
      ...Object.keys(base.manualSelections || {}),
      ...Object.keys(state.manualSelections || {})
    ]);
    const selectionsChanged = [...selectionCodes].some((code) =>
      (state.manualSelections?.[code] || "자동") !== (base.manualSelections?.[code] || "자동")
    );
    const corrections = [];
    if (state.project.eco !== "아니오") corrections.push("생태특성");
    if (state.project.landscape !== "아니오") corrections.push("자연경관");
    if (state.project.health !== "아니오") corrections.push("건강영향");
    if (state.project.tmdl !== "아니오") corrections.push("수질총량");

    $("simpleError").classList.toggle("hidden", valid);
    $("simpleEstimateValue").textContent = valid ? money(simpleResult.total) : "면적을 입력해 주세요";
    $("simpleEstimateBasis").textContent = valid
      ? `${fmt.format(area)}㎡ · ${differences.length ? "사용자 세부조건 반영" : "기본 세팅"} · 직접경비 ${money(simpleResult.directExpense)}`
      : "면적을 입력하면 현재 세부 입력조건으로 계산합니다.";

    $("simpleNoticePrimary").textContent = simpleResult.directExpense > 0
      ? `위 금액에는 세부 입력에 등록한 직접경비 ${money(simpleResult.directExpense)}이 포함되어 있습니다.`
      : "현재 직접경비는 0원으로 반영되어 있습니다.";
    $("simpleNoticeDetail").textContent = differences.length
      ? `세부 입력에서 변경한 조건(${differences.join(", ")})이 간편 산정 금액에 자동 반영되었습니다.`
      : "현재 기본 세팅(동·식물상 1회, 경관 포함 등)으로 계산하고 있으며, 세부 입력을 변경하면 이 금액도 즉시 바뀝니다.";

    const chips = [
      ratesChanged ? "사용자 노임·요율 반영" : "2026년 기본 노임단가",
      state.project.strategic === "예" ? "전략환경영향평가 실시" : "전략환경영향평가 미실시",
      `동·식물상 ${dec(state.project.floraCount)}회`,
      selectionsChanged ? "업무 포함·제외 변경 반영" : "기본 업무항목",
      corrections.length ? `${corrections.join("·")} 보정 반영` : "특수 보정 없음",
      simpleResult.directExpense > 0 ? `직접경비 ${money(simpleResult.directExpense)} 포함` : "직접경비 0원"
    ];
    $("simpleConditionChips").innerHTML = chips.map((label) => `<span>${esc(label)}</span>`).join("");
  }

  function getDetailDifferences(calculation = result) {
    const base = defaultState();
    const differences = [];
    if (state.project.strategic !== base.project.strategic) differences.push(`전략환경영향평가 ${state.project.strategic === "예" ? "실시" : "미실시"}`);
    if (Number(state.project.floraCount) !== Number(base.project.floraCount)) differences.push(`동·식물상 ${dec(state.project.floraCount)}회`);
    if (state.project.eco !== base.project.eco) differences.push("생태특성 보정");
    if (state.project.landscape !== base.project.landscape) differences.push("자연경관 보정");
    if (state.project.health !== base.project.health) differences.push("건강영향 보정");
    if (state.project.tmdl !== base.project.tmdl) differences.push("수질총량 보정");

    const rateLabels = {
      assessor: "환경영향평가사 노임단가",
      special: "특급 노임단가",
      advanced: "고급 노임단가",
      intermediate: "중급 노임단가",
      junior: "초급 노임단가",
      overheadRate: "제경비율",
      techRate: "기술료율",
      vatRate: "부가가치세율",
      roundUnit: "반올림 단위"
    };
    Object.keys(rateLabels).forEach((key) => {
      if (Number(state.rates[key]) !== Number(base.rates[key])) differences.push(rateLabels[key]);
    });
    const selectionCodes = new Set([
      ...Object.keys(base.manualSelections || {}),
      ...Object.keys(state.manualSelections || {})
    ]);
    const selectionChanged = [...selectionCodes].some((code) =>
      (state.manualSelections?.[code] || "자동") !== (base.manualSelections?.[code] || "자동")
    );
    if (selectionChanged) differences.push("업무 포함·제외 수동조정");
    if ((calculation?.directExpense || 0) > 0) differences.push("직접경비");
    return differences;
  }

  function renderDetailBasis() {
    const differences = getDetailDifferences();
    const banner = $("detailBasisBanner");
    banner.classList.toggle("mismatch", differences.length > 0);
    $("detailBasisTitle").textContent = "현재 세부 입력조건이 간편 산정에 적용됩니다.";
    $("detailBasisText").textContent = differences.length
      ? `기본 세팅과 다른 조건: ${differences.join(", ")}. 이 조건과 금액이 간편 산정에도 동일하게 반영됩니다.`
      : "현재 기본 세팅을 사용 중이며, 간편 산정과 세부 산정의 금액이 동일합니다.";
  }

  function renderSummary() {
    $("sumDirectLabor").textContent = money(result.directLabor);
    $("sumDirectExpense").textContent = money(result.directExpense);
    $("sumOverhead").textContent = money(result.overhead);
    $("sumTechnology").textContent = money(result.technologyFee);
    $("sumTotal").textContent = money(result.total);

    const factors = [
      ["① 식", result.factors.type1],
      ["② 대상면적", result.factors.type2],
      ["③ 동·식물상", result.factors.type3],
      ["㉮ 생태특성", result.factors.eco],
      ["㉯ 자연경관", result.factors.landscape],
      ["㉰ 건강영향", result.factors.health],
      ["㉱ 수질총량", result.factors.tmdl],
      ["조사횟수", result.factors.floraSurvey]
    ];
    $("coefficientGrid").innerHTML = factors.map(([label, value]) =>
      `<div><span>${esc(label)}</span><strong>${dec(value)}</strong></div>`
    ).join("");

    const warnings = [];
    if (!(Number(state.project.area) > 0)) warnings.push("대상면적은 0보다 큰 값으로 입력하십시오.");
    if (Number(state.project.floraCount) <= 0) warnings.push("동·식물상 조사횟수가 0회 이하입니다. 과업범위를 확인하십시오.");
    if (Object.values(state.rates).slice(0, 5).some((v) => Number(v) <= 0)) warnings.push("노임단가에 0원 이하 값이 있습니다.");
    if ((state.expenses || []).some((e) => Number(e.qty) < 0 || Number(e.unitPrice) < 0)) warnings.push("직접경비에 음수 수량 또는 단가가 있습니다.");
    const box = $("validationBox");
    box.classList.toggle("hidden", warnings.length === 0);
    box.innerHTML = warnings.map(esc).join("<br>");
    renderDetailBasis();
  }

  function renderWorkTable() {
    const search = $("workSearch").value.trim().toLowerCase();
    const filter = $("workFilter").value;
    const visible = result.itemResults.filter((item) => {
      const matchesSearch = !search || `${item.code} ${item.task}`.toLowerCase().includes(search);
      const matchesFilter = filter === "all" || item.group ||
        (filter === "included" ? item.final === "예" : item.final !== "예");
      return matchesSearch && matchesFilter;
    });

    $("workTableBody").innerHTML = visible.map((item) => {
      if (item.group) {
        return `<tr class="group-row"><td>${esc(item.code)}</td><td colspan="15">${esc(item.task)}</td></tr>`;
      }
      const manual = state.manualSelections[item.code] || "자동";
      const rowClass = item.final === "예" ? "" : "excluded-row";
      const title = item.note ? ` title="${esc(item.note)}"` : "";
      return `<tr class="${rowClass}"${title}>
        <td class="center">${esc(item.code)}</td>
        <td>${esc(item.task)}${item.note ? `<small class="row-note">${esc(item.note)}</small>` : ""}</td>
        <td class="center">${esc(item.auto)}</td>
        <td class="center">
          <select class="manual-select" data-code="${esc(item.code)}" aria-label="${esc(item.task)} 수동포함">
            <option value="자동"${manual === "자동" ? " selected" : ""}>자동</option>
            <option value="예"${manual === "예" ? " selected" : ""}>예</option>
            <option value="아니오"${manual === "아니오" ? " selected" : ""}>아니오</option>
          </select>
        </td>
        <td class="center"><b>${esc(item.final)}</b></td>
        <td class="num">${dec(item.areaFactor)}</td>
        <td class="num">${dec(item.correction)}</td>
        <td class="num">${dec(item.surveyFactor)}</td>
        <td class="num">${dec(item.finalFactor)}</td>
        ${item.gradeDays.map((v) => `<td class="num">${dec(v)}</td>`).join("")}
        <td class="num"><b>${dec(item.subtotalDays)}</b></td>
        <td class="num">${number(item.laborCost)}</td>
      </tr>`;
    }).join("");

    $("workTableFoot").innerHTML = `<tr>
      <th colspan="9">등급별 합계</th>
      ${result.gradeDays.map((v) => `<td class="num">${dec(v)}</td>`).join("")}
      <td class="num">${dec(result.gradeDays.reduce((a, b) => a + b, 0))}</td>
      <td class="num">${number(result.directLabor)}</td>
    </tr>`;

    document.querySelectorAll(".manual-select").forEach((select) => {
      select.addEventListener("change", () => {
        if (select.value === "자동") delete state.manualSelections[select.dataset.code];
        else state.manualSelections[select.dataset.code] = select.value;
        refresh({ work: true, expenses: false });
      });
    });
  }

  function renderExpenses() {
    $("expenseTableBody").innerHTML = state.expenses.map((expense, index) => `
      <tr>
        ${["item", "category", "basis", "qty", "unit", "unitPrice", "note"].map((field) => {
          const numeric = field === "qty" || field === "unitPrice";
          return `<td><input data-expense-index="${index}" data-expense-field="${field}"
            type="${numeric ? "number" : "text"}" ${numeric ? 'min="0" step="any"' : ""}
            value="${esc(expense[field])}" aria-label="${esc(field)}"></td>`;
        }).slice(0, 6).join("")}
        <td class="num" data-expense-amount="${index}">0</td>
        ${[`<td><input data-expense-index="${index}" data-expense-field="note" type="text" value="${esc(expense.note)}" aria-label="비고"></td>`].join("")}
        <td><button class="icon-button delete-expense" data-index="${index}" type="button" aria-label="직접경비 행 삭제">삭제</button></td>
      </tr>
    `).join("");

    document.querySelectorAll("[data-expense-index][data-expense-field]").forEach((input) => {
      input.addEventListener("input", () => {
        const index = Number(input.dataset.expenseIndex);
        const field = input.dataset.expenseField;
        state.expenses[index][field] = input.value;
        refresh({ work: false, expenses: false });
        const cell = document.querySelector(`[data-expense-amount="${index}"]`);
        if (cell) cell.textContent = number(result.expenses[index]?.amount || 0);
      });
    });
    document.querySelectorAll(".delete-expense").forEach((button) => {
      button.addEventListener("click", () => {
        state.expenses.splice(Number(button.dataset.index), 1);
        refresh({ work: false, expenses: true });
      });
    });
    updateExpenseAmounts();
  }

  function updateExpenseAmounts() {
    result.expenses.forEach((expense, index) => {
      const cell = document.querySelector(`[data-expense-amount="${index}"]`);
      if (cell) cell.textContent = number(expense.amount);
    });
    $("expenseTotal").textContent = number(result.directExpense);
  }

  function renderResult() {
    const areaText = `${number(result.area)}㎡`;
    const strategicText = state.project.strategic === "예" ? "실시(Ⅵ 제외·Ⅷ 포함)" : "미실시(Ⅵ 포함·Ⅷ 제외)";
    $("projectMeta").innerHTML = [
      ["사업명", state.project.name || "미입력"],
      ["대상면적", areaText],
      ["전략환경영향평가", strategicText],
      ["작성일", new Date().toLocaleDateString("ko-KR")]
    ].map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join("");

    const gradeKeys = CalcCore.GRADE_KEYS;
    $("gradeResultBody").innerHTML = gradeKeys.map((key, index) => `
      <tr><td>${esc(CalcCore.GRADE_LABELS[key])}</td>
      <td class="num">${dec(result.gradeDays[index])}</td>
      <td class="num">${number(state.rates[key])}</td>
      <td class="num">${number(result.gradeLabor[index])}</td></tr>
    `).join("");
    $("gradeResultFoot").innerHTML = `<tr><th>합계</th><th class="num">${dec(result.gradeDays.reduce((a,b)=>a+b,0))}</th><th></th><th class="num">${number(result.directLabor)}</th></tr>`;

    const costRows = [
      ["직접인건비", result.directLabor, "등급별 인·일 × 노임단가"],
      ["직접경비", result.directExpense, "입력 직접경비 합계"],
      ["제경비", result.overhead, `직접인건비 × ${dec(state.rates.overheadRate * 100)}%`],
      ["기술료", result.technologyFee, `(직접인건비+제경비) × ${dec(state.rates.techRate * 100)}%`],
      ["공급가액", result.supplyAmount, "직접인건비+직접경비+제경비+기술료"],
      ["부가가치세", result.vat, `공급가액 × ${dec(state.rates.vatRate * 100)}%`],
      ["총 대가", result.total, "공급가액+부가가치세"]
    ];
    $("costSummaryTable").innerHTML = `<tbody>${costRows.map(([label, value, formula], index) =>
      `<tr class="${index === costRows.length - 1 ? "total" : ""}"><th>${esc(label)}</th><td class="num">${number(value)}</td><td>${esc(formula)}</td></tr>`
    ).join("")}</tbody>`;

    const ref = $("constructionReference");
    if (result.construction3Percent !== null) {
      const sign = result.constructionComparison >= 0 ? "상회" : "미달";
      ref.classList.remove("hidden");
      ref.innerHTML = `<b>총공사비 3% 참고액:</b> ${money(result.construction3Percent)}<br>
        현재 총 대가는 참고액 대비 <b>${money(Math.abs(result.constructionComparison))} ${sign}</b>합니다.`;
    } else {
      ref.classList.add("hidden");
      ref.innerHTML = "";
    }

    const factorPairs = [
      ["② 대상면적", result.factors.type2], ["③ 동·식물상", result.factors.type3],
      ["㉮ 생태특성", result.factors.eco], ["㉯ 자연경관", result.factors.landscape],
      ["㉰ 건강영향", result.factors.health], ["㉱ 수질총량", result.factors.tmdl],
      ["조사횟수", result.factors.floraSurvey]
    ];
    $("reportFactors").innerHTML = factorPairs.map(([label, value]) =>
      `<div><span>${esc(label)}</span><b>${dec(value)}</b></div>`
    ).join("");

    $("includedWorkBody").innerHTML = result.itemResults
      .filter((item) => !item.group && item.final === "예")
      .map((item) => `<tr><td>${esc(item.code)}</td><td>${esc(item.task)}</td>
        <td class="num">${dec(item.finalFactor)}</td><td class="num">${dec(item.subtotalDays)}</td>
        <td class="num">${number(item.laborCost)}</td></tr>`).join("");
  }

  function refresh(options = { work: true, expenses: false }) {
    result = CalcCore.calculate(state, window.WORK_ITEMS);
    persist();
    renderSimple();
    renderSummary();
    if (options.work) renderWorkTable();
    if (options.expenses) renderExpenses(); else updateExpenseAmounts();
    renderResult();
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function safeFilename() {
    return (state.project.name || "소규모_환경영향평가_대가산정").replace(/[\\/:*?"<>|]/g, "_");
  }

  function exportJson() {
    download(`${safeFilename()}_산정자료.json`, JSON.stringify({
      app: "소규모 환경영향평가 대가산정 2026",
      exportedAt: new Date().toISOString(),
      state
    }, null, 2), "application/json;charset=utf-8");
  }

  function importJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        state = structuredMerge(defaultState(), parsed.state || parsed);
        syncInputs();
        $("workSearch").value = "";
        $("workFilter").value = "all";
        refresh({ work: true, expenses: true });
        alert("산정자료를 불러왔습니다.");
      } catch {
        alert("올바른 산정자료 JSON 파일이 아닙니다.");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function csvCell(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const lines = [
      ["사업명", state.project.name],
      ["대상면적(㎡)", result.area],
      ["전략환경영향평가", state.project.strategic],
      ["총 대가(원)", result.total],
      [],
      ["코드","기본업무","자동적용","수동포함","최종적용","환산계수","보정계수","조사횟수계수","최종계수",
       "평가사 인일","특급 인일","고급 인일","중급 인일","초급 인일","인일 소계","직접인건비(원)"]
    ];
    result.itemResults.filter((item) => !item.group).forEach((item) => {
      lines.push([
        item.code,item.task,item.auto,state.manualSelections[item.code] || "자동",item.final,
        item.areaFactor,item.correction,item.surveyFactor,item.finalFactor,
        ...item.gradeDays,item.subtotalDays,item.laborCost
      ]);
    });
    lines.push([],["직접인건비",result.directLabor],["직접경비",result.directExpense],["제경비",result.overhead],
      ["기술료",result.technologyFee],["공급가액",result.supplyAmount],["부가가치세",result.vat],["총 대가",result.total]);
    const csv = "\ufeff" + lines.map((row) => row.map(csvCell).join(",")).join("\r\n");
    download(`${safeFilename()}_산정내역.csv`, csv, "text/csv;charset=utf-8");
  }

  function applySimpleDefaultsToDetail() {
    const area = Math.max(0, Number($("simpleArea").value) || 0);
    const projectName = state.project.name;
    const constructionCost = state.project.constructionCost;
    state = defaultState();
    state.project.area = area;
    state.project.name = projectName;
    state.project.constructionCost = constructionCost;
    syncInputs();
    $("workSearch").value = "";
    $("workFilter").value = "all";
    refresh({ work: true, expenses: true });
  }

  function bindActions() {
    document.querySelectorAll(".tab-button").forEach((button) => button.addEventListener("click", () => setTab(button.dataset.tab)));
    $("headerToDetailBtn").addEventListener("click", () => setTab("input"));
    $("goDetailedBtn").addEventListener("click", () => {
      setTab("input");
    });
    $("applySimpleDefaultsBtn").addEventListener("click", applySimpleDefaultsToDetail);
    $("workSearch").addEventListener("input", renderWorkTable);
    $("workFilter").addEventListener("change", renderWorkTable);

    $("resetSelectionsBtn").addEventListener("click", () => {
      state.manualSelections = structuredClone(defaultState().manualSelections);
      refresh({ work: true, expenses: false });
    });
    $("addExpenseBtn").addEventListener("click", () => {
      state.expenses.push({ item:"", category:"", basis:"", qty:"", unit:"식", unitPrice:"", note:"" });
      refresh({ work: false, expenses: true });
    });
    $("resetExpensesBtn").addEventListener("click", () => {
      state.expenses = structuredClone(window.DEFAULT_EXPENSES);
      refresh({ work: false, expenses: true });
    });
    $("saveJsonBtn").addEventListener("click", exportJson);
    $("loadJsonInput").addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      if (file) importJson(file);
      event.target.value = "";
    });
    $("exportCsvBtn").addEventListener("click", exportCsv);
    $("printBtn").addEventListener("click", () => {
      setTab("result");
      setTimeout(() => window.print(), 150);
    });
    $("resetBtn").addEventListener("click", () => {
      if (!confirm("입력값과 수동조정, 직접경비를 모두 초기화하시겠습니까?")) return;
      state = defaultState();
      localStorage.removeItem(STORAGE_KEY);
      syncInputs();
      $("workSearch").value = "";
      $("workFilter").value = "all";
      refresh({ work: true, expenses: true });
    });
  }

  syncInputs();
  bindInputs();
  bindActions();
  result = CalcCore.calculate(state, window.WORK_ITEMS);
  renderExpenses();
  refresh({ work: true, expenses: false });
})();
