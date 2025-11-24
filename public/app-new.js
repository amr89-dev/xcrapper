// Global variables
let currentUrl = "";
let currentSelectors = [];
let selectedSelectors = [];
let scrapedData = [];

// DOM elements
const urlInput = document.getElementById("url-input");
const continueStep1 = document.getElementById("continue-step-1");
const knowSelectorsYes = document.getElementById("know-selectors-yes");
const knowSelectorsNo = document.getElementById("know-selectors-no");
const manualSelectorsInput = document.getElementById("manual-selectors-input");
const testManualSelectors = document.getElementById("test-manual-selectors");
const manualSelectorsResult = document.getElementById(
  "manual-selectors-result"
);
const scanLoading = document.getElementById("scan-loading");
const selectorsContainer = document.getElementById("selectors-container");
const selectedCount = document.getElementById("selected-count");
const continueWithSelectors = document.getElementById(
  "continue-with-selectors"
);
const scrapeAllPages = document.getElementById("scrape-all-pages");
const specificPagesInput = document.getElementById("specific-pages-input");
const maxPagesInput = document.getElementById("max-pages-input");
const startScraping = document.getElementById("start-scraping");
const scrapingProgress = document.getElementById("scraping-progress");
const progressText = document.getElementById("progress-text");
const exportBtn = document.getElementById("export-btn");
const exportFormat = document.getElementById("export-format");
const statusIndicator = document.getElementById("status-indicator");
const toastContainer = document.getElementById("toast-container");

// Steps
const step1 = document.getElementById("step-1");
const step2 = document.getElementById("step-2");
const step3a = document.getElementById("step-3a");
const step3b = document.getElementById("step-3b");
const step4 = document.getElementById("step-4");
const step5 = document.getElementById("step-5");

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  lucide.createIcons();
  updateStatus("Ready", "green");
});

// Utility functions
function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `
    transform transition-all duration-300 translate-x-full
    bg-white border-l-4 rounded-lg shadow-lg p-4 max-w-sm
    ${
      type === "success"
        ? "border-green-500"
        : type === "error"
        ? "border-red-500"
        : type === "warning"
        ? "border-yellow-500"
        : "border-blue-500"
    }
  `;

  toast.innerHTML = `
    <div class="flex items-center space-x-2">
      <i data-lucide="${
        type === "success"
          ? "check-circle"
          : type === "error"
          ? "x-circle"
          : type === "warning"
          ? "alert-triangle"
          : "info"
      }" class="w-4 h-4 ${
    type === "success"
      ? "text-green-500"
      : type === "error"
      ? "text-red-500"
      : type === "warning"
      ? "text-yellow-500"
      : "text-blue-500"
  }"></i>
      <span class="text-gray-800">${message}</span>
    </div>
  `;

  toastContainer.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => {
    toast.classList.remove("translate-x-full");
  }, 100);

  setTimeout(() => {
    toast.classList.add("translate-x-full");
    setTimeout(() => {
      toastContainer.removeChild(toast);
    }, 300);
  }, 5000);
}

function updateStatus(status, color = "green") {
  const indicator = statusIndicator.querySelector("div");
  const text = statusIndicator.querySelector("span");

  indicator.className = `w-2 h-2 bg-${color}-400 rounded-full animate-pulse`;
  text.textContent = status;
}

function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

// API functions
async function analyzeUrl(url) {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to analyze URL");
  }

  return response.json();
}

async function testManualSelector(url, selector) {
  const response = await fetch("/api/test-selector", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, selector }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to test selector");
  }

  return response.json();
}

async function scrapeData(url, selectors, scrapAllPages, maxPages) {
  const response = await fetch("/api/scrape", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url,
      selectors,
      maxItems: 200,
      scrapAllPages,
      maxPages,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to scrape data");
  }

  return response.json();
}

async function exportData(data, format, filename) {
  const response = await fetch("/api/export", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data, format, filename }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to export data");
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.style.display = "none";
  a.href = url;
  a.download =
    response.headers
      .get("Content-Disposition")
      ?.split("filename=")[1]
      ?.replace(/"/g, "") || `export.${format}`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

// Step 1: URL Input
continueStep1.addEventListener("click", () => {
  const url = urlInput.value.trim();

  if (!url) {
    showToast("Por favor ingresa una URL", "warning");
    return;
  }

  if (!isValidUrl(url)) {
    showToast("Por favor ingresa una URL válida", "error");
    return;
  }

  currentUrl = url;
  step1.classList.add("hidden");
  step2.classList.remove("hidden");
  showToast("URL guardada correctamente", "success");
});

// Step 2: Selector Choice
knowSelectorsYes.addEventListener("click", () => {
  step2.classList.add("hidden");
  step3a.classList.remove("hidden");
});

knowSelectorsNo.addEventListener("click", async () => {
  step2.classList.add("hidden");
  step3b.classList.remove("hidden");
  scanLoading.classList.remove("hidden");
  updateStatus("Escaneando...", "yellow");

  try {
    const result = await analyzeUrl(currentUrl);

    if (result.selectors && result.selectors.length > 0) {
      currentSelectors = result.selectors;
      renderAutoSelectors(result.selectors);
      showToast(`${result.selectors.length} selectores encontrados`, "success");
    } else {
      showToast("No se encontraron selectores", "warning");
    }
    updateStatus("Selectores detectados", "green");
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
    updateStatus("Error", "red");
  } finally {
    scanLoading.classList.add("hidden");
  }
});

// Step 3A: Manual Selectors
testManualSelectors.addEventListener("click", async () => {
  const selectorsInput = manualSelectorsInput.value.trim();

  if (!selectorsInput) {
    showToast("Por favor ingresa al menos un selector", "warning");
    return;
  }

  const selectors = selectorsInput
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s);

  testManualSelectors.disabled = true;
  testManualSelectors.innerHTML = "<span>Probando...</span>";
  manualSelectorsResult.classList.add("hidden");

  try {
    const results = [];

    for (const selector of selectors) {
      const result = await testManualSelector(currentUrl, selector);
      results.push({ selector, ...result });
    }

    // Display results
    const successResults = results.filter((r) => r.success);
    const failedResults = results.filter((r) => !r.success);

    if (successResults.length > 0) {
      manualSelectorsResult.innerHTML = `
        <div class="space-y-3">
          <div class="text-green-700 font-semibold">
            ✅ ${successResults.length} selector(es) válido(s)
          </div>
          ${successResults
            .map(
              (r) => `
            <div class="border border-green-200 rounded p-3 bg-green-50">
              <div class="font-mono text-sm font-semibold">${r.selector}</div>
              <div class="text-xs text-gray-600">${
                r.count
              } elementos encontrados</div>
              <div class="mt-2 space-y-1">
                ${r.samples
                  .slice(0, 2)
                  .map(
                    (sample) => `
                  <div class="text-xs bg-white p-1 rounded">${sample.text.substring(
                    0,
                    60
                  )}...</div>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
            )
            .join("")}
          ${
            failedResults.length > 0
              ? `
            <div class="text-red-700 text-sm">
              ❌ ${
                failedResults.length
              } selector(es) no encontrado(s): ${failedResults
                  .map((r) => r.selector)
                  .join(", ")}
            </div>
          `
              : ""
          }
        </div>
      `;
      manualSelectorsResult.classList.remove("hidden");

      // Store successful selectors
      selectedSelectors = successResults.map((r) => ({
        name: r.selector.replace(/[.#]/g, "").split(/[-_\s]/)[0],
        selector: r.selector,
        type: r.samples[0]?.type || "text",
      }));

      // Show continue button
      setTimeout(() => {
        if (confirm("¿Deseas continuar con estos selectores?")) {
          step3a.classList.add("hidden");
          step4.classList.remove("hidden");
        }
      }, 1000);
    } else {
      manualSelectorsResult.innerHTML = `
        <div class="text-red-700 p-3 bg-red-50 rounded">
          ❌ No se encontraron elementos con los selectores proporcionados
        </div>
      `;
      manualSelectorsResult.classList.remove("hidden");
    }
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
  } finally {
    testManualSelectors.disabled = false;
    testManualSelectors.innerHTML =
      '<span>Probar Selectores</span><i data-lucide="search" class="w-4 h-4"></i>';
    lucide.createIcons();
  }
});

// Step 3B: Auto Scan Results
function renderAutoSelectors(selectors) {
  selectorsContainer.innerHTML = selectors
    .map(
      (selector, index) => `
        <div class="border border-gray-200 rounded-lg p-2 hover:shadow-md transition-all">
          <div class="mb-2">
            <div class="flex items-center space-x-1 mb-1">
              <input 
                type="checkbox" 
                id="selector-${index}"
                class="selector-checkbox rounded"
                data-index="${index}"
              >
              <span class="text-xs text-gray-500 bg-gray-100 px-1 py-0.5 rounded">${
                selector.count
              }</span>
            </div>
            <label for="selector-${index}" class="font-mono text-xs font-medium text-gray-800 cursor-pointer block truncate">
              ${selector.selector}
            </label>
            <div class="mt-1">
              <span class="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                selector.type === "image"
                  ? "bg-purple-100 text-purple-800"
                  : selector.type === "link"
                  ? "bg-blue-100 text-blue-800"
                  : selector.type === "price"
                  ? "bg-green-100 text-green-800"
                  : selector.type === "title"
                  ? "bg-orange-100 text-orange-800"
                  : "bg-gray-100 text-gray-800"
              }">
                ${selector.type}
              </span>
            </div>
          </div>
          
          <div class="text-xs text-gray-600 bg-gray-50 rounded px-1.5 py-1 truncate">
            ${(selector.samples[0]?.text || "No preview").substring(0, 30)}${
        (selector.samples[0]?.text || "").length > 30 ? "..." : ""
      }
          </div>
          
          <div class="name-input-container hidden mt-2">
            <input 
              type="text" 
              id="name-${index}"
              placeholder="Nombre del campo"
              class="selector-name w-full px-1.5 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
            >
          </div>
        </div>
      `
    )
    .join("");

  // Add event listeners
  document.querySelectorAll(".selector-checkbox").forEach((checkbox) => {
    checkbox.addEventListener("change", handleSelectorChange);
  });

  document.querySelectorAll(".selector-name").forEach((input) => {
    input.addEventListener("input", updateSelectedSelectors);
  });

  lucide.createIcons();
}

function handleSelectorChange(event) {
  const checkbox = event.target;
  const index = parseInt(checkbox.dataset.index);
  const nameInputContainer = checkbox
    .closest("div")
    .parentElement.querySelector(".name-input-container");
  const nameInput = document.getElementById(`name-${index}`);

  if (checkbox.checked) {
    nameInputContainer.classList.remove("hidden");

    // Auto-suggest name based on selector
    const selector = currentSelectors[index];
    if (selector.type === "price") {
      nameInput.value = "precio";
    } else if (selector.type === "title") {
      nameInput.value = "titulo";
    } else if (selector.type === "image") {
      nameInput.value = "imagen";
    } else if (selector.type === "link") {
      nameInput.value = "enlace";
    } else {
      nameInput.value = selector.selector
        .replace(/[.#]/g, "")
        .split(/[-_\s]/)[0];
    }
  } else {
    nameInputContainer.classList.add("hidden");
    nameInput.value = "";
  }

  updateSelectedSelectors();
}

function updateSelectedSelectors() {
  selectedSelectors = [];

  document
    .querySelectorAll(".selector-checkbox:checked")
    .forEach((checkbox) => {
      const index = parseInt(checkbox.dataset.index);
      const nameInput = document.getElementById(`name-${index}`);
      const selector = currentSelectors[index];

      if (nameInput.value.trim()) {
        selectedSelectors.push({
          name: nameInput.value.trim(),
          selector: selector.selector,
          type: selector.type,
        });
      }
    });

  selectedCount.textContent = selectedSelectors.length;

  if (selectedSelectors.length > 0) {
    continueWithSelectors.classList.remove("hidden");
  } else {
    continueWithSelectors.classList.add("hidden");
  }
}

continueWithSelectors.addEventListener("click", () => {
  if (selectedSelectors.length === 0) {
    showToast("Por favor selecciona al menos un selector", "warning");
    return;
  }

  step3b.classList.add("hidden");
  step4.classList.remove("hidden");
  showToast(`${selectedSelectors.length} selectores seleccionados`, "success");
});

// Step 4: Pagination Config
scrapeAllPages.addEventListener("change", () => {
  if (scrapeAllPages.checked) {
    specificPagesInput.classList.add("hidden");
  } else {
    specificPagesInput.classList.remove("hidden");
  }
});

startScraping.addEventListener("click", async () => {
  if (selectedSelectors.length === 0) {
    showToast("No hay selectores seleccionados", "warning");
    return;
  }

  const scrapAll = scrapeAllPages.checked;
  const maxPages = scrapAll ? 50 : parseInt(maxPagesInput.value) || 5;

  startScraping.disabled = true;
  scrapingProgress.classList.remove("hidden");
  updateStatus("Scrapeando...", "yellow");

  try {
    progressText.textContent = "Iniciando scraping...";

    const result = await scrapeData(
      currentUrl,
      selectedSelectors,
      scrapAll,
      maxPages
    );
    scrapedData = result.data;

    progressText.textContent = `Completado: ${result.count} elementos de ${result.pagesScraped} páginas`;

    if (scrapedData.length > 0) {
      renderResults(scrapedData, result.pagesScraped);
      step4.classList.add("hidden");
      step5.classList.remove("hidden");
      showToast(`Scraping completado: ${result.count} elementos`, "success");
      updateStatus("Completado", "green");
    } else {
      showToast("No se encontraron datos", "warning");
      updateStatus("Sin datos", "yellow");
    }
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
    updateStatus("Error", "red");
  } finally {
    startScraping.disabled = false;
    setTimeout(() => {
      scrapingProgress.classList.add("hidden");
    }, 2000);
  }
});

// Step 5: Results
function renderResults(data, pagesScraped = 1) {
  if (!data || data.length === 0) {
    document.getElementById("results-stats").innerHTML =
      '<p class="text-gray-500">No se encontraron datos.</p>';
    document.getElementById("results-table").innerHTML = "";
    return;
  }

  // Stats
  const stats = document.getElementById("results-stats");
  stats.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-6">
        <div class="flex items-center space-x-2">
          <i data-lucide="database" class="w-4 h-4 text-gray-500"></i>
          <span class="text-sm text-gray-600">${
            data.length
          } elementos extraídos</span>
        </div>
        <div class="flex items-center space-x-2">
          <i data-lucide="columns" class="w-4 h-4 text-gray-500"></i>
          <span class="text-sm text-gray-600">${
            Object.keys(data[0] || {}).length
          } campos</span>
        </div>
        <div class="flex items-center space-x-2">
          <i data-lucide="layers" class="w-4 h-4 text-gray-500"></i>
          <span class="text-sm text-gray-600">${pagesScraped} páginas</span>
        </div>
      </div>
      <div class="text-xs text-gray-400">
        ${new Date().toLocaleString()}
      </div>
    </div>
  `;

  // Table
  const table = document.getElementById("results-table");
  const headers = Object.keys(data[0] || {});

  table.innerHTML = `
    <table class="min-w-full divide-y divide-gray-200">
      <thead class="bg-gray-50">
        <tr>
          ${headers
            .map(
              (header) => `
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              ${header}
            </th>
          `
            )
            .join("")}
        </tr>
      </thead>
      <tbody class="bg-white divide-y divide-gray-200">
        ${data
          .slice(0, 50)
          .map(
            (row) => `
          <tr class="hover:bg-gray-50">
            ${headers
              .map(
                (header) => `
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                ${
                  row[header]
                    ? row[header].startsWith("http") &&
                      (row[header].includes(".jpg") ||
                        row[header].includes(".png") ||
                        row[header].includes(".gif") ||
                        row[header].includes(".webp"))
                      ? `<img src="${row[header]}" alt="Image" class="w-16 h-16 object-cover rounded">`
                      : row[header].startsWith("http")
                      ? `<a href="${row[header]}" target="_blank" class="text-blue-500 hover:underline">Link</a>`
                      : `<div class="max-w-xs truncate" title="${row[header]}">${row[header]}</div>`
                    : "-"
                }
              </td>
            `
              )
              .join("")}
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
    ${
      data.length > 50
        ? `
      <div class="p-4 text-center text-sm text-gray-500 bg-gray-50">
        Mostrando 50 de ${data.length} elementos. Exporta para ver todos los datos.
      </div>
    `
        : ""
    }
  `;

  lucide.createIcons();
}

// Export
exportBtn.addEventListener("click", async () => {
  if (!scrapedData || scrapedData.length === 0) {
    showToast("No hay datos para exportar", "warning");
    return;
  }

  const format = exportFormat.value;
  const filename = `xcrapper_data_${new Date().toISOString().split("T")[0]}`;

  try {
    await exportData(scrapedData, format, filename);
    showToast(`Datos exportados en formato ${format.toUpperCase()}`, "success");
  } catch (error) {
    showToast(`Error al exportar: ${error.message}`, "error");
  }
});

// Enter key support for URL input
urlInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    continueStep1.click();
  }
});
