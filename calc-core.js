(function (global) {
  "use strict";

  const GRADE_KEYS = ["assessor", "special", "advanced", "intermediate", "junior"];
  const GRADE_LABELS = {
    assessor: "환경영향평가사",
    special: "특급평가자",
    advanced: "고급평가자",
    intermediate: "중급평가자",
    junior: "초급평가자"
  };

  function n(value, fallback = 0) {
    const parsed = typeof value === "string" ? Number(value.replace(/,/g, "")) : Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function round(value, digits = 0) {
    const p = 10 ** digits;
    return Math.round((n(value) + Number.EPSILON) * p) / p;
  }

  function roundUnit(value, unit) {
    const u = Math.max(1, n(unit, 1));
    return Math.round(n(value) / u) * u;
  }

  function factorFor(type, areaValue) {
    const area = Math.max(0, n(areaValue));
    if (type === "①") return 1;
    if (type === "②") {
      if (area <= 10000) return 0.25;
      if (area <= 100000) return round((area / 100000) ** 0.6, 2);
      if (area <= 1000000) return round((area / 100000) ** 0.3, 2);
      return 2;
    }
    if (type === "③") {
      if (area <= 30000) return 0.49;
      if (area <= 1000000) return round((area / 100000) ** 0.6, 2);
      return 3.98;
    }
    return 0;
  }

  function autoApplication(condition, strategicCompleted) {
    if (condition === "구분") return "구분";
    if (condition === "기본") return "예";
    if (condition === "전략미거침") return strategicCompleted === "예" ? "아니오" : "예";
    if (condition === "전략협의내용") return strategicCompleted === "예" ? "예" : "아니오";
    if (condition === "해양별도") return "별도";
    return "예";
  }

  function correctionFactor(flags, project) {
    let factor = 1;
    if (flags.eco) factor *= project.eco === "예" ? 1.2 : 1;
    if (flags.landscape) factor *= project.landscape === "예" ? 2 : 1;
    if (flags.health) factor *= project.health === "예" ? 1.15 : 1;
    if (flags.tmdl) factor *= project.tmdl === "예" ? 1.4 : 1;
    return factor;
  }

  function expenseAmount(expense) {
    const qty = n(expense.qty, NaN);
    const unitPrice = n(expense.unitPrice, NaN);
    if (!Number.isFinite(qty) || !Number.isFinite(unitPrice)) return 0;
    return Math.round(qty * unitPrice);
  }

  function calculate(state, items) {
    const project = state.project || {};
    const rates = state.rates || {};
    const selections = state.manualSelections || {};
    const area = Math.max(0, n(project.area));
    const floraCount = Math.max(0, n(project.floraCount, 1));
    const floraSurveyFactor = round(floraCount / 2, 2);

    const gradeTotals = [0, 0, 0, 0, 0];
    const itemResults = items.map((item) => {
      if (item.group) {
        return {
          ...item,
          auto: "구분",
          final: "구분",
          areaFactor: 0,
          correction: 1,
          surveyFactor: 1,
          finalFactor: 0,
          gradeDays: [0, 0, 0, 0, 0],
          subtotalDays: 0,
          laborCost: 0
        };
      }

      const auto = autoApplication(item.condition, project.strategic);
      const manual = selections[item.code] || "자동";
      const final = manual === "자동" ? auto : manual;
      const areaFactor = factorFor(item.factorType, area);
      const correction = correctionFactor(item.flags, project);
      const surveyFactor = item.code === "Ⅶ.1.1" ? floraSurveyFactor : 1;
      const finalFactor = areaFactor * correction * surveyFactor;
      const gradeDays = item.base.map((base) => final === "예" ? round(base * finalFactor, 2) : 0);
      gradeDays.forEach((days, index) => { gradeTotals[index] += days; });
      const subtotalDays = round(gradeDays.reduce((sum, value) => sum + value, 0), 2);
      const rateArray = [
        n(rates.assessor), n(rates.special), n(rates.advanced),
        n(rates.intermediate), n(rates.junior)
      ];
      const laborCost = roundUnit(
        gradeDays.reduce((sum, days, index) => sum + days * rateArray[index], 0),
        rates.roundUnit
      );

      return {
        ...item, auto, final, areaFactor, correction, surveyFactor,
        finalFactor, gradeDays, subtotalDays, laborCost
      };
    });

    const rateArray = [
      n(rates.assessor), n(rates.special), n(rates.advanced),
      n(rates.intermediate), n(rates.junior)
    ];
    const gradeDays = gradeTotals.map((v) => round(v, 2));
    const gradeLabor = gradeDays.map((days, index) => roundUnit(days * rateArray[index], rates.roundUnit));
    const directLabor = gradeLabor.reduce((sum, value) => sum + value, 0);
    const expenses = (state.expenses || []).map((expense) => ({ ...expense, amount: expenseAmount(expense) }));
    const directExpense = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const overhead = roundUnit(directLabor * n(rates.overheadRate, 1.1), rates.roundUnit);
    const technologyFee = roundUnit((directLabor + overhead) * n(rates.techRate, 0.2), rates.roundUnit);
    const supplyAmount = directLabor + directExpense + overhead + technologyFee;
    const vat = roundUnit(supplyAmount * n(rates.vatRate, 0.1), rates.roundUnit);
    const total = supplyAmount + vat;

    const constructionCost = n(project.constructionCost, NaN);
    const construction3Percent = Number.isFinite(constructionCost) && constructionCost < 1000000000
      ? Math.round(constructionCost * 0.03)
      : null;

    return {
      area,
      factors: {
        type1: 1,
        type2: factorFor("②", area),
        type3: factorFor("③", area),
        eco: project.eco === "예" ? 1.2 : 1,
        landscape: project.landscape === "예" ? 2 : 1,
        health: project.health === "예" ? 1.15 : 1,
        tmdl: project.tmdl === "예" ? 1.4 : 1,
        floraSurvey: floraSurveyFactor
      },
      itemResults,
      gradeDays,
      gradeLabor,
      directLabor,
      expenses,
      directExpense,
      overhead,
      technologyFee,
      supplyAmount,
      vat,
      total,
      construction3Percent,
      constructionComparison: construction3Percent === null ? null : total - construction3Percent
    };
  }

  const api = {
    GRADE_KEYS,
    GRADE_LABELS,
    n,
    round,
    roundUnit,
    factorFor,
    autoApplication,
    correctionFactor,
    expenseAmount,
    calculate
  };

  global.CalcCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
