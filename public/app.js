// Global variables
let currentSelectors = [];
let selectedSelectors = [];
let scrapedData = [];

// DOM elements
const urlInput = document.getElementById("url-input");
const analyzeBtn = document.getElementById("analyze-btn");
const analyzeLoading = document.getElementById("analyze-loading");
const selectionSection = document.getElementById("selection-section");
const selectorsContainer = document.getElementById("selectors-container");
const paginationInfo = document.getElementById("pagination-info");
const pagesCount = document.getElementById("pages-count");
const selectedCount = document.getElementById("selected-count");
const scrapeBtn = document.getElementById("scrape-btn");
const scrapeLoading = document.getElementById("scrape-loading");
const resultsSection = document.getElementById("results-section");
const exportBtn = document.getElementById("export-btn");
const exportFormat = document.getElementById("export-format");
const statusIndicator = document.getElementById("status-indicator");
const toastContainer = document.getElementById("toast-container");
const selectorSearch = document.getElementById("selector-search");
const visibleCount = document.getElementById("visible-count");
const totalCount = document.getElementById("total-count");
const clearSearch = document.getElementById("clear-search");
const manualSelector = document.getElementById("manual-selector");
const testSelectorBtn = document.getElementById("test-selector-btn");
const manualSelectorResult = document.getElementById("manual-selector-result");

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  lucide.createIcons();
  updateStatus("Ready", "green");

  // Setup focus checkboxes behavior
  setupFocusCheckboxes();
});

// Setup focus checkboxes behavior
function setupFocusCheckboxes() {
  const focusAll = document.getElementById("focus-all");
  const otherFocusBoxes = [
    "focus-titles",
    "focus-prices",
    "focus-images",
    "focus-links",
    "focus-descriptions",
    "focus-brands",
    "focus-ratings",
  ];

  // When "Todo" is checked, uncheck others
  focusAll.addEventListener("change", () => {
    if (focusAll.checked) {
      otherFocusBoxes.forEach((id) => {
        document.getElementById(id).checked = false;
      });
    }
  });

  // When any other is checked, uncheck "Todo"
  otherFocusBoxes.forEach((id) => {
    document.getElementById(id).addEventListener("change", (e) => {
      if (e.target.checked) {
        focusAll.checked = false;
      }
    });
  });
}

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
  // Back to simple API call without focus parameters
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

async function scrapeData(url, selectors, scrapAllPages = false) {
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
      maxPages: 50, // Aumentar límite significativamente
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

// UI functions
function renderSelectors(selectors, pagination) {
  currentSelectors = selectors;
  selectedSelectors = [];

  // Show pagination info
  if (pagination && pagination.found) {
    paginationInfo.classList.remove("hidden");
    pagesCount.textContent = pagination.totalLinks;
  } else {
    paginationInfo.classList.add("hidden");
  }

  // Render selectors in grid format
  selectorsContainer.innerHTML = selectors
    .map(
      (selector, index) => `
        <div class="selector-card border border-gray-200 rounded-lg p-2 hover:shadow-md transition-all cursor-pointer" data-index="${index}">
            <div class="mb-2">
                <div class="flex items-center space-x-1 mb-1">
                    <input 
                        type="checkbox" 
                        id="selector-${index}"
                        class="selector-checkbox rounded"
                        data-index="${index}"
                        onclick="event.stopPropagation()"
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
                        : "bg-gray-100 text-gray-800"
                    }">
                        ${selector.type}
                    </span>
                </div>
            </div>
            
            <!-- Collapsed preview -->
            <div class="preview-collapsed">
                <div class="text-xs text-gray-600 bg-gray-50 rounded px-1.5 py-1 truncate mb-1">
                    ${(selector.samples[0]?.text || "No preview").substring(
                      0,
                      30
                    )}${
        (selector.samples[0]?.text || "").length > 30 ? "..." : ""
      }
                </div>
                <div class="flex items-center justify-center">
                    <span class="text-xs text-blue-500">Ver ejemplos</span>
                    <i data-lucide="chevron-down" class="w-3 h-3 text-gray-400 ml-1"></i>
                </div>
            </div>
            
            <!-- Expanded examples -->
            <div class="examples-expanded hidden">
                <div class="space-y-1 mb-2 max-h-24 overflow-y-auto">
                    ${selector.samples
                      .map(
                        (sample) => `
                        <div class="text-xs text-gray-600 bg-gray-50 rounded px-1.5 py-1">
                            ${sample.text.substring(0, 50)}${
                          sample.text.length > 50 ? "..." : ""
                        }
                        </div>
                    `
                      )
                      .join("")}
                </div>
                <div class="flex items-center justify-center">
                    <span class="text-xs text-blue-500">Colapsar</span>
                    <i data-lucide="chevron-up" class="w-3 h-3 text-gray-400 ml-1"></i>
                </div>
            </div>
            
            <!-- Name input -->
            <div class="name-input-container hidden mt-2">
                <input 
                    type="text" 
                    id="name-${index}"
                    placeholder="Nombre del campo"
                    class="selector-name w-full px-1.5 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                    onclick="event.stopPropagation()"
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

  // Add click listeners for expanding/collapsing examples
  document.querySelectorAll(".selector-card").forEach((card) => {
    card.addEventListener("click", toggleSelectorExamples);
  });

  updateSelectedCount();
  updateVisibleCount();

  // Add search functionality
  selectorSearch.addEventListener("input", filterSelectors);
  clearSearch.addEventListener("click", clearSearchFilter);
}

// Search and filter functions
function filterSelectors() {
  const searchTerm = selectorSearch.value.toLowerCase().trim();
  const selectorCards = selectorsContainer.querySelectorAll(".border");

  if (searchTerm === "") {
    // Show all selectors
    selectorCards.forEach((card) => {
      card.style.display = "block";
    });
    clearSearch.classList.add("hidden");
  } else {
    // Filter selectors
    clearSearch.classList.remove("hidden");
    selectorCards.forEach((card, index) => {
      const selector = currentSelectors[index];
      const selectorText = selector.selector.toLowerCase();
      const samplesText = selector.samples
        .map((s) => s.text.toLowerCase())
        .join(" ");

      const matches =
        selectorText.includes(searchTerm) ||
        samplesText.includes(searchTerm) ||
        selector.type.toLowerCase().includes(searchTerm);

      card.style.display = matches ? "block" : "none";
    });
  }

  updateVisibleCount();
}

function clearSearchFilter() {
  selectorSearch.value = "";
  filterSelectors();
}

function updateVisibleCount() {
  const visibleCards = selectorsContainer.querySelectorAll(
    ".border[style*='block'], .border:not([style])"
  );
  const hiddenCards = selectorsContainer.querySelectorAll(
    ".border[style*='none']"
  );

  const visible = currentSelectors.length - hiddenCards.length;
  visibleCount.textContent = visible;
  totalCount.textContent = currentSelectors.length;
}

function handleSelectorChange(event) {
  const checkbox = event.target;
  const index = parseInt(checkbox.dataset.index);
  const nameInput = document.getElementById(`name-${index}`);
  const nameInputContainer = checkbox
    .closest(".selector-card")
    .querySelector(".name-input-container");

  if (checkbox.checked) {
    nameInput.disabled = false;
    nameInputContainer.classList.remove("hidden");

    // Auto-suggest name based on selector
    const selector = currentSelectors[index];
    if (selector.selector.includes("price")) {
      nameInput.value = "precio";
    } else if (
      selector.selector.includes("title") ||
      selector.selector.includes("name")
    ) {
      nameInput.value = "titulo";
    } else if (
      selector.selector.includes("image") ||
      selector.selector.includes("img")
    ) {
      nameInput.value = "imagen";
    } else if (selector.selector.includes("link")) {
      nameInput.value = "enlace";
    } else if (selector.selector.includes("brand")) {
      nameInput.value = "marca";
    } else if (
      selector.selector.includes("rating") ||
      selector.selector.includes("star")
    ) {
      nameInput.value = "calificacion";
    } else {
      nameInput.value = selector.selector
        .replace(/[.#]/g, "")
        .split(/[-_\s]/)[0];
    }

    // Focus after a small delay to ensure visibility
    setTimeout(() => nameInput.focus(), 100);
  } else {
    nameInput.disabled = true;
    nameInput.value = "";
    nameInputContainer.classList.add("hidden");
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

  updateSelectedCount();
  scrapeBtn.disabled = selectedSelectors.length === 0;
}

function updateSelectedCount() {
  selectedCount.textContent = selectedSelectors.length;
}

// Toggle selector examples expansion
function toggleSelectorExamples(event) {
  const card = event.currentTarget;
  const previewCollapsed = card.querySelector(".preview-collapsed");
  const examplesExpanded = card.querySelector(".examples-expanded");
  const nameInputContainer = card.querySelector(".name-input-container");
  const checkbox = card.querySelector(".selector-checkbox");

  // Toggle visibility
  if (examplesExpanded.classList.contains("hidden")) {
    // Expand
    previewCollapsed.classList.add("hidden");
    examplesExpanded.classList.remove("hidden");
    card.classList.add("ring-2", "ring-blue-200");
  } else {
    // Collapse
    previewCollapsed.classList.remove("hidden");
    examplesExpanded.classList.add("hidden");
    card.classList.remove("ring-2", "ring-blue-200");
  }

  // Show/hide name input based on checkbox state
  if (checkbox.checked) {
    nameInputContainer.classList.remove("hidden");
  } else {
    nameInputContainer.classList.add("hidden");
  }

  // Re-create icons after DOM changes
  lucide.createIcons();
}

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

// Event handlers
analyzeBtn.addEventListener("click", async () => {
  const url = urlInput.value.trim();

  if (!url) {
    showToast("Por favor ingresa una URL", "warning");
    return;
  }

  if (!isValidUrl(url)) {
    showToast("Por favor ingresa una URL válida", "error");
    return;
  }

  analyzeBtn.disabled = true;
  analyzeLoading.classList.remove("hidden");
  updateStatus("Analizando...", "yellow");

  try {
    const result = await analyzeUrl(url);

    if (result.selectors && result.selectors.length > 0) {
      renderSelectors(result.selectors, result.pagination);
      selectionSection.classList.remove("hidden");
      showToast(
        `Análisis completado. ${result.totalSelectors} selectores con repetición encontrados.`,
        "success"
      );
    } else {
      showToast(
        "No se encontraron selectores con repetición en esta página",
        "warning"
      );
    }

    updateStatus("Listo para extraer", "green");
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
    updateStatus("Error", "red");
  } finally {
    analyzeBtn.disabled = false;
    analyzeLoading.classList.add("hidden");
  }
});

scrapeBtn.addEventListener("click", async () => {
  const url = urlInput.value.trim();
  const scrapAllPages =
    document.getElementById("scrape-all-pages")?.checked || false;

  if (selectedSelectors.length === 0) {
    showToast("Por favor selecciona al menos un selector", "warning");
    return;
  }

  scrapeBtn.disabled = true;
  scrapeLoading.classList.remove("hidden");
  updateStatus("Extrayendo datos...", "yellow");

  try {
    const result = await scrapeData(url, selectedSelectors, scrapAllPages);
    scrapedData = result.data;

    renderResults(scrapedData, result.pagesScraped);
    resultsSection.classList.remove("hidden");

    const message = scrapAllPages
      ? `Extracción masiva completada. ${result.count} elementos de ${result.pagesScraped} páginas.`
      : `Extracción completada. ${result.count} elementos obtenidos.`;

    showToast(message, "success");
    updateStatus("Datos extraídos", "green");

    resultsSection.scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    showToast(`Error: ${error.message}`, "error");
    updateStatus("Error", "red");
  } finally {
    scrapeBtn.disabled = false;
    scrapeLoading.classList.add("hidden");
  }
});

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

// Manual selector test
testSelectorBtn.addEventListener("click", async () => {
  const url = urlInput.value.trim();
  const selector = manualSelector.value.trim();

  if (!url) {
    showToast("Por favor ingresa una URL primero", "warning");
    return;
  }

  if (!selector) {
    showToast("Por favor ingresa un selector", "warning");
    return;
  }

  if (!isValidUrl(url)) {
    showToast("Por favor ingresa una URL válida", "error");
    return;
  }

  testSelectorBtn.disabled = true;
  testSelectorBtn.innerHTML = "<span>Probando...</span>";

  try {
    const result = await testManualSelector(url, selector);

    if (result.success) {
      manualSelectorResult.innerHTML = `
        <div class="text-green-700">
          <strong>✅ Selector válido:</strong> ${
            result.count
          } elementos encontrados
          <div class="mt-2 space-y-1">
            ${result.samples
              .slice(0, 3)
              .map(
                (sample) =>
                  `<div class="text-xs bg-gray-100 p-1 rounded">${sample.text.substring(
                    0,
                    80
                  )}${sample.text.length > 80 ? "..." : ""}</div>`
              )
              .join("")}
          </div>
        </div>
      `;
      manualSelectorResult.classList.remove("hidden");
      showToast(
        `Selector válido: ${result.count} elementos encontrados`,
        "success"
      );
    } else {
      manualSelectorResult.innerHTML = `
        <div class="text-red-700">
          <strong>❌ ${result.message}</strong>
        </div>
      `;
      manualSelectorResult.classList.remove("hidden");
      showToast(result.message, "error");
    }
  } catch (error) {
    manualSelectorResult.innerHTML = `
      <div class="text-red-700">
        <strong>❌ Error:</strong> ${error.message}
      </div>
    `;
    manualSelectorResult.classList.remove("hidden");
    showToast(`Error: ${error.message}`, "error");
  } finally {
    testSelectorBtn.disabled = false;
    testSelectorBtn.innerHTML =
      '<span>Probar</span><i data-lucide="search" class="w-3 h-3"></i>';
    lucide.createIcons();
  }
});

// Enter key support for URL input
urlInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    analyzeBtn.click();
  }
});
