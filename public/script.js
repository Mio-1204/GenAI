let parsedData = null;
let headers = null;

const fileInput = document.getElementById("fileInput");
const fileInfo = document.getElementById("fileInfo");
const configSection = document.getElementById("configSection");
const numericColumnSelect = document.getElementById("numericColumnSelect");
const generateBtn = document.getElementById("generateBtn");
const infographicSection = document.getElementById("infographicSection");

const kpiRows = document.getElementById("kpiRows");
const kpiMin = document.getElementById("kpiMin");
const kpiMax = document.getElementById("kpiMax");
const kpiMean = document.getElementById("kpiMean");
const kpiMedian = document.getElementById("kpiMedian");

const infographicTitle = document.getElementById("infographicTitle");
const summaryText = document.getElementById("summaryText");

fileInput.addEventListener("change", handleFileChange);
generateBtn.addEventListener("click", handleGenerateClick);

function handleFileChange(event) {
  const file = event.target.files[0];
  if (!file) return;

  fileInfo.textContent = `Selected: ${file.name}`;

  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (results) => {
      parsedData = results.data;
      headers = results.meta.fields || [];
      populateNumericColumns();
    },
  });
}

function populateNumericColumns() {
  numericColumnSelect.innerHTML = "";
  const firstRow = parsedData[0];

  headers.forEach((col) => {
    const val = Number(firstRow[col]);
    if (!isNaN(val)) {
      const opt = document.createElement("option");
      opt.value = col;
      opt.textContent = col;
      numericColumnSelect.appendChild(opt);
    }
  });

  configSection.classList.remove("hidden");
}

function handleGenerateClick() {
  const summaryType = document.querySelector(
    'input[name="summaryType"]:checked'
  ).value;

  if (summaryType === "whole") {
    generateWholeDatasetSummary();
  } else {
    generateColumnSummary();
  }
}

function generateColumnSummary() {
  const col = numericColumnSelect.value;
  const nums = parsedData.map((r) => Number(r[col])).filter((v) => !isNaN(v));
  if (!nums.length) return alert("No numeric values found.");

  const stats = calcStats(nums);
  showInfographic(col, stats, nums.length);
}

function generateWholeDatasetSummary() {
  const total = parsedData.length;
  const dataPreview = parsedData.slice(0, 5); // first 5 rows for AI context

  infographicTitle.textContent = "Infographic: Entire Dataset";
  kpiRows.textContent = total;
  kpiMin.textContent = "-";
  kpiMax.textContent = "-";
  kpiMean.textContent = "-";
  kpiMedian.textContent = "-";

  infographicSection.classList.remove("hidden");
  summaryText.textContent = "Generating AI summary...";

  fetch("/api/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ wholeDataset: true, totalRows: total, dataPreview }),
  })
    .then((r) => r.json())
    .then((d) => (summaryText.textContent = d.summary || "No summary."))
    .catch((err) => {
      console.error(err);
      summaryText.textContent = "Error contacting AI server.";
    });
}

function calcStats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted.at(-1);
  const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  const median =
    sorted.length % 2
      ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  return { min, max, mean, median };
}

function showInfographic(col, stats, usedCount) {
  const total = parsedData.length;
  infographicTitle.textContent = `Infographic for "${col}"`;
  kpiRows.textContent = total;
  kpiMin.textContent = stats.min.toFixed(2);
  kpiMax.textContent = stats.max.toFixed(2);
  kpiMean.textContent = stats.mean.toFixed(2);
  kpiMedian.textContent = stats.median.toFixed(2);

  infographicSection.classList.remove("hidden");
  summaryText.textContent = "Generating AI summary...";

  fetch("/api/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ columnName: col, stats, totalRows: total, usedCount }),
  })
    .then((r) => r.json())
    .then((d) => (summaryText.textContent = d.summary || "No summary."))
    .catch((err) => {
      console.error(err);
      summaryText.textContent = "Error contacting AI server.";
    });
}
