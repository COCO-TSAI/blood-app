const STORAGE_KEY = "daily-blood-pressure-records";
const THEME_STORAGE_KEY = "blood-pressure-theme";
const form = document.querySelector("#record-form");
const recordList = document.querySelector("#record-list");
const recordCount = document.querySelector("#record-count");
const formMessage = document.querySelector("#form-message");
const themeToggle = document.querySelector("#theme-toggle");
const themeIcon = document.querySelector("#theme-icon");
const themeLabel = document.querySelector("#theme-label");
const themeStatus = document.querySelector("#theme-status");
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "切換為淺色模式" : "切換為深色模式");
  themeIcon.textContent = isDark ? "☾" : "☀";
  themeLabel.textContent = isDark ? "深色" : "淺色";
  themeColor.setAttribute("content", isDark ? "#121916" : "#f6f7f3");
}

function initializeTheme() {
  let theme = "light";

  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "dark" || savedTheme === "light") {
      theme = savedTheme;
    }
  } catch (error) {
    themeStatus.textContent = "無法讀取主題偏好，本次使用淺色模式。";
    console.error("讀取主題偏好失敗：", error);
  }

  applyTheme(theme);
}

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    themeStatus.textContent = "";
  } catch (error) {
    themeStatus.textContent = "無法保存主題偏好，本次切換仍會保留。";
    console.error("儲存主題偏好失敗：", error);
  }
});

function readRecords() {
  try {
    const storedRecords = localStorage.getItem(STORAGE_KEY);
    if (storedRecords === null) return [];

    const records = JSON.parse(storedRecords);
    if (!Array.isArray(records)) throw new Error("紀錄格式不正確。");
    return records;
  } catch (error) {
    formMessage.textContent = "無法讀取本機紀錄，請確認瀏覽器儲存空間可用。";
    console.error("讀取血壓紀錄失敗：", error);
    return [];
  }
}

let records = readRecords();

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderRecords() {
  recordList.replaceChildren();
  recordCount.textContent = `${records.length} 筆紀錄`;

  if (records.length === 0) {
    recordList.append(createTextElement("div", "empty-state", "目前還沒有紀錄，新增一筆開始記錄吧。"));
    return;
  }

  records.forEach((record) => {
    const card = document.createElement("article");
    card.className = "record-card";

    const summary = document.createElement("div");
    summary.append(createTextElement("p", "record-time", record.timestamp));

    const values = document.createElement("div");
    values.className = "record-values";
    values.append(
      createTextElement("span", "record-reading", `${record.systolic} / ${record.diastolic}`),
      createTextElement("span", "record-units", "mmHg"),
      createTextElement("span", "record-separator", "·"),
      createTextElement("span", "record-pulse", `脈搏 ${record.pulse} 次／分鐘`)
    );
    summary.append(values);

    const meta = document.createElement("div");
    meta.className = "record-meta";
    const medicationClass = record.medication === "未服藥"
      ? "medication-tag is-unmedicated"
      : "medication-tag";
    meta.append(createTextElement("span", medicationClass, record.medication));

    card.append(summary, meta);
    if (record.notes) {
      const notes = document.createElement("p");
      notes.className = "record-notes";
      notes.append(
        createTextElement("strong", "", "備註"),
        document.createTextNode(record.notes)
      );
      card.append(notes);
    }

    recordList.append(card);
  });
}

function getPositiveInteger(input) {
  const value = input.value.trim();
  if (value === "") return null;

  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  const systolic = getPositiveInteger(form.elements.systolic);
  const diastolic = getPositiveInteger(form.elements.diastolic);
  const pulse = getPositiveInteger(form.elements.pulse);

  if (systolic === null || diastolic === null || pulse === null) {
    formMessage.textContent = "請輸入收縮壓、舒張壓與脈搏的正整數。";
    const firstInvalid = [form.elements.systolic, form.elements.diastolic, form.elements.pulse]
      .find((input) => getPositiveInteger(input) === null);
    firstInvalid.focus();
    return;
  }

  const record = {
    systolic,
    diastolic,
    pulse,
    medication: form.elements.medication.value,
    notes: form.elements.notes.value.trim(),
    timestamp: new Date().toLocaleString("zh-TW", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    })
  };
  const updatedRecords = [record, ...records];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
  } catch (error) {
    formMessage.textContent = "儲存失敗，請確認瀏覽器儲存空間可用後再試。";
    console.error("儲存血壓紀錄失敗：", error);
    return;
  }

  records = updatedRecords;
  renderRecords();
  form.reset();
  formMessage.textContent = "紀錄已儲存。";
});

initializeTheme();
renderRecords();
