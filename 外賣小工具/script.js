// 取得頁面上會使用到的表單、按鈕與訊息區塊。
const form = document.getElementById("profit-form");
const clearButton = document.getElementById("clear-button");
const errorMessage = document.getElementById("error-message");
const resultSection = document.getElementById("result-section");
const decisionBox = document.getElementById("decision-box");
const decisionText = document.getElementById("decision-text");

// 集中管理所有輸入欄位，方便讀取與重設。
const fields = {
  orderAmount: document.getElementById("orderAmount"),
  distance: document.getElementById("distance"),
  fuelPrice: document.getElementById("fuelPrice"),
  fuelEfficiency: document.getElementById("fuelEfficiency"),
  timeSpent: document.getElementById("timeSpent"),
  otherCosts: document.getElementById("otherCosts"),
  targetHourlyRate: document.getElementById("targetHourlyRate"),
  minimumProfit: document.getElementById("minimumProfit")
};

// 集中管理結果欄位。
const outputs = {
  income: document.getElementById("result-income"),
  fuelCost: document.getElementById("result-fuel-cost"),
  otherCost: document.getElementById("result-other-cost"),
  netProfit: document.getElementById("result-net-profit"),
  hourlyRate: document.getElementById("result-hourly-rate"),
  incomePerKm: document.getElementById("result-income-per-km"),
  profitPerKm: document.getElementById("result-profit-per-km")
};

// 把數字顯示成小數點後 1 位，例如 30 會顯示為 30.0。
function formatNumber(number) {
  return Number(number).toFixed(1);
}

// 顯示錯誤訊息，並標示有問題的欄位。
function showError(message, invalidFields = []) {
  errorMessage.textContent = message;
  errorMessage.classList.add("show");

  invalidFields.forEach((field) => {
    field.closest(".input-wrap").classList.add("input-invalid");
  });

  if (invalidFields.length > 0) {
    invalidFields[0].focus();
  }
}

// 每次驗證前先清除舊的錯誤狀態。
function clearErrors() {
  errorMessage.textContent = "";
  errorMessage.classList.remove("show");

  document.querySelectorAll(".input-invalid").forEach((element) => {
    element.classList.remove("input-invalid");
  });
}

// 讀取欄位中的數字；空白欄位會回傳 NaN，方便後續驗證。
function getNumber(field) {
  return field.value.trim() === "" ? NaN : Number(field.value);
}

// 檢查必要欄位與數字範圍。
// 驗證通過後，才回傳可供計算的資料。
function validateAndGetData() {
  clearErrors();

  const data = {
    orderAmount: getNumber(fields.orderAmount),
    distance: getNumber(fields.distance),
    fuelPrice: getNumber(fields.fuelPrice),
    fuelEfficiency: getNumber(fields.fuelEfficiency),
    timeSpent: getNumber(fields.timeSpent),
    otherCosts:
      fields.otherCosts.value.trim() === ""
        ? 0
        : Number(fields.otherCosts.value),
    targetHourlyRate: getNumber(fields.targetHourlyRate),
    minimumProfit: getNumber(fields.minimumProfit)
  };

  const missingFields = [];

  const requiredKeys = [
    "orderAmount",
    "distance",
    "fuelPrice",
    "fuelEfficiency",
    "timeSpent",
    "targetHourlyRate",
    "minimumProfit"
  ];

  requiredKeys.forEach((key) => {
    if (Number.isNaN(data[key])) {
      missingFields.push(fields[key]);
    }
  });

  if (missingFields.length > 0) {
    showError(
      "請填寫所有必要欄位後再開始計算。",
      missingFields
    );
    return null;
  }

  // 公里、油耗與時間會作為除數，因此必須大於 0。
  const positiveFields = [
    [data.distance, fields.distance],
    [data.fuelEfficiency, fields.fuelEfficiency],
    [data.timeSpent, fields.timeSpent]
  ];

  const invalidPositiveFields = positiveFields
    .filter(([value]) => {
      return !Number.isFinite(value) || value <= 0;
    })
    .map(([, field]) => field);

  if (invalidPositiveFields.length > 0) {
    showError(
      "配送公里數、車輛油耗與花費時間都必須大於 0。",
      invalidPositiveFields
    );
    return null;
  }

  // 金額與設定值不可為負數。
  // 其他成本空白時，會自動使用 0。
  const nonNegativeFields = [
    [data.orderAmount, fields.orderAmount],
    [data.fuelPrice, fields.fuelPrice],
    [data.otherCosts, fields.otherCosts],
    [data.targetHourlyRate, fields.targetHourlyRate],
    [data.minimumProfit, fields.minimumProfit]
  ];

  const invalidNonNegativeFields = nonNegativeFields
    .filter(([value]) => {
      return !Number.isFinite(value) || value < 0;
    })
    .map(([, field]) => field);

  if (invalidNonNegativeFields.length > 0) {
    showError(
      "金額、油價、其他成本與目標設定不能是負數。",
      invalidNonNegativeFields
    );
    return null;
  }

  return data;
}

// 依照淨利與目標時薪決定文字及提示顏色。
function getDecision(
  netProfit,
  hourlyRate,
  minimumProfit,
  targetHourlyRate
) {
  if (netProfit < 0) {
    return {
      text: "虧損，不建議接",
      type: "danger"
    };
  }

  if (netProfit < minimumProfit) {
    return {
      text: "利潤過低，謹慎接",
      type: "warning"
    };
  }

  if (hourlyRate < targetHourlyRate) {
    return {
      text: "時薪不足，不建議接",
      type: "danger"
    };
  }

  return {
    text: "可接，這單合理",
    type: "success"
  };
}

// 使用者送出表單時進行試算。
form.addEventListener("submit", (event) => {
  // 阻止表單重新整理頁面。
  event.preventDefault();

  const data = validateAndGetData();

  // 驗證失敗便停止計算。
  if (!data) {
    return;
  }

  // 油費成本 = 公里數 ÷ 油耗 × 油價
  const fuelCost =
    data.distance /
    data.fuelEfficiency *
    data.fuelPrice;

  // 淨利 = 本單金額 - 油費成本 - 其他成本
  const netProfit =
    data.orderAmount -
    fuelCost -
    data.otherCosts;

  // 換算時薪 = 淨利 ÷ 花費分鐘 × 60
  const hourlyRate =
    netProfit /
    data.timeSpent *
    60;

  // 每公里收入 = 本單金額 ÷ 配送公里數
  const incomePerKm =
    data.orderAmount /
    data.distance;

  // 每公里淨利 = 淨利 ÷ 配送公里數
  const profitPerKm =
    netProfit /
    data.distance;

  const decision = getDecision(
    netProfit,
    hourlyRate,
    data.minimumProfit,
    data.targetHourlyRate
  );

  // 將結果更新到畫面，全部顯示到小數點後 1 位。
  outputs.income.textContent =
    `NT$ ${formatNumber(data.orderAmount)}`;

  outputs.fuelCost.textContent =
    `NT$ ${formatNumber(fuelCost)}`;

  outputs.otherCost.textContent =
    `NT$ ${formatNumber(data.otherCosts)}`;

  outputs.netProfit.textContent =
    `NT$ ${formatNumber(netProfit)}`;

  outputs.hourlyRate.textContent =
    `NT$ ${formatNumber(hourlyRate)}／時`;

  outputs.incomePerKm.textContent =
    `NT$ ${formatNumber(incomePerKm)}／公里`;

  outputs.profitPerKm.textContent =
    `NT$ ${formatNumber(profitPerKm)}／公里`;

  // 移除舊狀態，再套用本次結果的顏色。
  decisionBox.className =
    `decision-box ${decision.type}`;

  decisionText.textContent =
    decision.text;

  // 手機上計算後自動捲到結果區，使用起來更順手。
  resultSection.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

// 使用者修改欄位時，立即移除該欄位的紅色錯誤框。
Object.values(fields).forEach((field) => {
  field.addEventListener("input", () => {
    field
      .closest(".input-wrap")
      .classList.remove("input-invalid");
  });
});

// 清除所有輸入與結果。
// 依照需求，包含原本的預設值也一併清空。
clearButton.addEventListener("click", () => {
  form.reset();

  Object.values(fields).forEach((field) => {
    field.value = "";
  });

  clearErrors();

  Object.values(outputs).forEach((output) => {
    output.textContent = "—";
  });

  decisionBox.className =
    "decision-box neutral";

  decisionText.textContent =
    "等待計算";

  fields.orderAmount.focus();
});