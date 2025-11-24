// ============================================
// XCrapper - Unified Wizard Application
// ============================================

// Global State
const state = {
  currentStep: 1,
  selectedFlow: null, // 'manual' or 'auto'
  url: '',
  manualSelectors: [],
  autoSelectors: [],
  selectedAutoSelectors: [],
  paginationInfo: null,
  scrapingConfig: {
    scrapeAllPages: true,
    maxPages: 10,
    pageDelay: 2000,
    pageTimeout: 30000
  },
  scrapedData: [],
  isScrapingCancelled: false
};

// DOM Elements
const elements = {
  // Stepper
  stepIndicators: document.querySelectorAll('.step-indicator'),
  wizardSteps: document.querySelectorAll('.wizard-step'),
  
  // Navigation
  prevBtn: document.getElementById('prev-step'),
  nextBtn: document.getElementById('next-step'),
  
  // Step 1
  urlInput: document.getElementById('url-input'),
  urlValidation: document.getElementById('url-validation'),
  
  // Step 2
  flowManual: document.getElementById('flow-manual'),
  flowAuto: document.getElementById('flow-auto'),
  
  // Step 3A - Manual
  manualSelectorsContainer: document.getElementById('manual-selectors-container'),
  addSelectorBtn: document.getElementById('add-selector-btn'),
  
  // Step 3B - Auto
  analyzeLoading: document.getElementById('analyze-loading'),
  selectorSearch: document.getElementById('selector-search'),
  selectorsContainer: document.getElementById('selectors-container'),
  visibleCount: document.getElementById('visible-count'),
  totalCount: document.getElementById('total-count'),
  clearSearch: document.getElementById('clear-search'),
  autoSelectedCount: document.getElementById('auto-selected-count'),
  
  // Step 4
  paginationInfo: document.getElementById('pagination-info'),
  scrapeAllPages: document.getElementById('scrape-all-pages'),
  pageLimitContainer: document.getElementById('page-limit-container'),
  maxPagesInput: document.getElementById('max-pages-input'),
  pageDelay: document.getElementById('page-delay'),
  pageTimeout: document.getElementById('page-timeout'),
  
  // Step 5
  progressBar: document.getElementById('progress-bar'),
  progressPercentage: document.getElementById('progress-percentage'),
  pagesProcessed: document.getElementById('pages-processed'),
  pagesTotal: document.getElementById('pages-total'),
  itemsExtracted: document.getElementById('items-extracted'),
  elapsedTime: document.getElementById('elapsed-time'),
  activityLog: document.getElementById('activity-log'),
  cancelScraping: document.getElementById('cancel-scraping'),
  
  // Step 6
  resultsStats: document.getElementById('results-stats'),
  resultsTable: document.getElementById('results-table'),
  exportFormat: document.getElementById('export-format'),
  exportBtn: document.getElementById('export-btn'),
  
  // Global
  statusIndicator: document.getElementById('status-indicator'),
  toastContainer: document.getElementById('toast-container')
};

// ============================================
// Utility Functions
// ============================================

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `
    transform transition-all duration-300 translate-x-full
    bg-white border-l-4 rounded-lg shadow-lg p-4 max-w-sm
    ${type === 'success' ? 'border-green-500' :
      type === 'error' ? 'border-red-500' :
      type === 'warning' ? 'border-yellow-500' :
      'border-blue-500'}
  `;

  const iconName = type === 'success' ? 'check-circle' :
                   type === 'error' ? 'x-circle' :
                   type === 'warning' ? 'alert-triangle' : 'info';
  
  const iconColor = type === 'success' ? 'text-green-500' :
                    type === 'error' ? 'text-red-500' :
                    type === 'warning' ? 'text-yellow-500' :
                    'text-blue-500';

  toast.innerHTML = `
    <div class="flex items-center space-x-2">
      <i data-lucide="${iconName}" class="w-4 h-4 ${iconColor}"></i>
      <span class="text-gray-800">${message}</span>
    </div>
  `;

  elements.toastContainer.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => toast.classList.remove('translate-x-full'), 100);
  setTimeout(() => {
    toast.classList.add('translate-x-full');
    setTimeout(() => elements.toastContainer.removeChild(toast), 300);
  }, 5000);
}

function updateStatus(status, color = 'green') {
  const indicator = elements.statusIndicator.querySelector('div');
  const text = elements.statusIndicator.querySelector('span');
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

// ============================================
// Wizard Navigation
// ============================================

function updateStepper() {
  elements.stepIndicators.forEach((indicator, index) => {
    const stepNum = index + 1;
    const circle = indicator.querySelector('div');
    const label = indicator.querySelector('span');
    
    // Remove all state classes
    indicator.classList.remove('completed', 'active');
    circle.className = 'w-10 h-10 rounded-full flex items-center justify-center font-semibold mb-2 z-10';
    
    if (stepNum < state.currentStep) {
      // Completed step
      indicator.classList.add('completed');
      circle.classList.add('bg-green-500', 'text-white');
      circle.innerHTML = '<i data-lucide="check" class="w-5 h-5"></i>';
      label.classList.remove('text-gray-500');
      label.classList.add('text-gray-700');
    } else if (stepNum === state.currentStep) {
      // Active step
      indicator.classList.add('active');
      circle.classList.add('bg-blue-500', 'text-white');
      circle.textContent = stepNum;
      label.classList.remove('text-gray-500');
      label.classList.add('text-gray-700');
    } else {
      // Future step
      circle.classList.add('bg-gray-300', 'text-gray-600');
      circle.textContent = stepNum;
      label.classList.add('text-gray-500');
    }
  });
  
  lucide.createIcons();
}

function showStep(stepNumber) {
  // Hide all steps
  elements.wizardSteps.forEach(step => step.classList.remove('active'));
  
  // Determine which step to show
  let stepToShow;
  if (stepNumber === 3) {
    // Step 3 depends on selected flow
    stepToShow = state.selectedFlow === 'manual' ? '3a' : '3b';
  } else {
    stepToShow = stepNumber.toString();
  }
  
  // Show the appropriate step
  const targetStep = document.querySelector(`.wizard-step[data-step="${stepToShow}"]`);
  if (targetStep) {
    targetStep.classList.add('active');
  }
  
  // Update navigation buttons
  elements.prevBtn.disabled = stepNumber === 1;
  
  // Update next button text
  if (stepNumber === 6) {
    elements.nextBtn.innerHTML = '<span>Nueva extracción</span><i data-lucide="refresh-cw" class="w-4 h-4"></i>';
  } else {
    elements.nextBtn.innerHTML = '<span>Siguiente</span><i data-lucide="arrow-right" class="w-4 h-4"></i>';
  }
  
  lucide.createIcons();
}

function goToStep(stepNumber) {
  state.currentStep = stepNumber;
  updateStepper();
  showStep(stepNumber);
  
  // Trigger step-specific actions
  onStepEnter(stepNumber);
}

function nextStep() {
  if (canProceedToNextStep()) {
    // Special handling for step 5 (scraping)
    if (state.currentStep === 4) {
      // Go to step 5 and start scraping
      goToStep(5);
      startScraping();
    } else if (state.currentStep === 6) {
      // Reset to step 1
      resetWizard();
    } else {
      goToStep(state.currentStep + 1);
    }
  }
}

function prevStep() {
  if (state.currentStep > 1) {
    // Skip step 5 when going back
    if (state.currentStep === 6) {
      goToStep(4);
    } else {
      goToStep(state.currentStep - 1);
    }
  }
}

function canProceedToNextStep() {
  switch (state.currentStep) {
    case 1:
      // Validate URL
      const url = elements.urlInput.value.trim();
      if (!url) {
        showToast('Por favor ingresa una URL', 'warning');
        return false;
      }
      if (!isValidUrl(url)) {
        showToast('Por favor ingresa una URL válida', 'error');
        return false;
      }
      state.url = url;
      return true;
      
    case 2:
      // Validate flow selection
      if (!state.selectedFlow) {
        showToast('Por favor selecciona un flujo de trabajo', 'warning');
        return false;
      }
      return true;
      
    case 3:
      // Validate selectors
      if (state.selectedFlow === 'manual') {
        if (state.manualSelectors.length === 0) {
          showToast('Por favor agrega al menos un selector', 'warning');
          return false;
        }
        // Validate all selectors have names
        const invalidSelectors = state.manualSelectors.filter(s => !s.name || !s.selector);
        if (invalidSelectors.length > 0) {
          showToast('Todos los selectores deben tener nombre y selector CSS', 'warning');
          return false;
        }
      } else {
        if (state.selectedAutoSelectors.length === 0) {
          showToast('Por favor selecciona al menos un selector', 'warning');
          return false;
        }
      }
      return true;
      
    case 4:
      // Configuration is always valid (has defaults)
      return true;
      
    case 5:
      // Can't manually proceed from scraping step
      return false;
      
    case 6:
      // Can proceed (will reset)
      return true;
      
    default:
      return true;
  }
}

function onStepEnter(stepNumber) {
  switch (stepNumber) {
    case 3:
      if (state.selectedFlow === 'auto') {
        // Start automatic analysis
        analyzePageForSelectors();
      } else {
        // Initialize manual selectors if empty
        if (state.manualSelectors.length === 0) {
          addManualSelector();
        }
      }
      break;
      
    case 4:
      // Detect pagination
      detectPagination();
      break;
      
    case 6:
      // Render results
      renderResults();
      break;
  }
}

function resetWizard() {
  state.currentStep = 1;
  state.selectedFlow = null;
  state.manualSelectors = [];
  state.autoSelectors = [];
  state.selectedAutoSelectors = [];
  state.scrapedData = [];
  
  elements.urlInput.value = '';
  goToStep(1);
  showToast('Wizard reiniciado', 'info');
}

// ============================================
// Step 2: Flow Selection
// ============================================

function selectFlow(flow) {
  state.selectedFlow = flow;
  
  // Update UI
  document.querySelectorAll('.flow-option').forEach(btn => {
    btn.classList.remove('border-blue-500', 'border-purple-500', 'shadow-lg');
    btn.classList.add('border-gray-300');
  });
  
  if (flow === 'manual') {
    elements.flowManual.classList.remove('border-gray-300');
    elements.flowManual.classList.add('border-blue-500', 'shadow-lg');
  } else {
    elements.flowAuto.classList.remove('border-gray-300');
    elements.flowAuto.classList.add('border-purple-500', 'shadow-lg');
  }
  
  showToast(`Flujo ${flow === 'manual' ? 'manual' : 'automático'} seleccionado`, 'success');
}

// ============================================
// Step 3A: Manual Selectors
// ============================================

function addManualSelector() {
  const index = state.manualSelectors.length;
  const selector = {
    id: Date.now(),
    selector: '',
    name: '',
    type: 'text'
  };
  
  state.manualSelectors.push(selector);
  renderManualSelectors();
}

function removeManualSelector(id) {
  state.manualSelectors = state.manualSelectors.filter(s => s.id !== id);
  renderManualSelectors();
}

function renderManualSelectors() {
  elements.manualSelectorsContainer.innerHTML = state.manualSelectors.map((selector, index) => `
    <div class="border border-gray-200 rounded-lg p-4" data-selector-id="${selector.id}">
      <div class="flex items-center justify-between mb-3">
        <h4 class="font-medium text-gray-700">Selector ${index + 1}</h4>
        ${state.manualSelectors.length > 1 ? `
          <button 
            onclick="removeManualSelector(${selector.id})"
            class="text-red-500 hover:text-red-700"
          >
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        ` : ''}
      </div>
      
      <div class="space-y-3">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Selector CSS o atributo data-*
          </label>
          <input
            type="text"
            class="selector-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder=".product-title, #price, [data-product-id]"
            value="${selector.selector}"
            data-selector-id="${selector.id}"
            data-field="selector"
          />
        </div>
        
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Nombre del campo
          </label>
          <input
            type="text"
            class="selector-input w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="titulo, precio, imagen"
            value="${selector.name}"
            data-selector-id="${selector.id}"
            data-field="name"
          />
        </div>
        
        <button
          onclick="testManualSelector(${selector.id})"
          class="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
        >
          <i data-lucide="search" class="w-4 h-4"></i>
          <span>Probar selector</span>
        </button>
        
        <div id="test-result-${selector.id}" class="hidden"></div>
      </div>
    </div>
  `).join('');
  
  // Add event listeners
  document.querySelectorAll('.selector-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const id = parseInt(e.target.dataset.selectorId);
      const field = e.target.dataset.field;
      const selector = state.manualSelectors.find(s => s.id === id);
      if (selector) {
        selector[field] = e.target.value;
      }
    });
  });
  
  lucide.createIcons();
}

async function testManualSelector(id) {
  const selector = state.manualSelectors.find(s => s.id === id);
  if (!selector || !selector.selector) {
    showToast('Ingresa un selector primero', 'warning');
    return;
  }
  
  const resultDiv = document.getElementById(`test-result-${id}`);
  resultDiv.innerHTML = '<p class="text-sm text-gray-600">Probando...</p>';
  resultDiv.classList.remove('hidden');
  
  try {
    const response = await fetch('/api/test-selector', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: state.url,
        selector: selector.selector
      })
    });
    
    const result = await response.json();
    
    // Check for errors
    if (result.error) {
      resultDiv.innerHTML = `
        <div class="bg-red-50 border border-red-200 rounded p-3">
          <p class="text-sm text-red-700 font-medium mb-1">❌ ${result.error}</p>
          ${result.details ? `
            <p class="text-xs text-red-600 font-mono mb-2">${result.details}</p>
          ` : ''}
          ${result.details && result.details.includes('HeadlessX is not configured') ? `
            <div class="bg-yellow-50 border border-yellow-200 rounded p-2 mt-2">
              <p class="text-xs font-medium text-yellow-800 mb-1">🔧 Configuración requerida:</p>
              <p class="text-xs text-yellow-700">
                Configura HeadlessX en el archivo .env
              </p>
            </div>
          ` : ''}
        </div>
      `;
      showToast('Error al probar selector', 'error');
      return;
    }
    
    if (result.success && result.count > 0) {
      resultDiv.innerHTML = `
        <div class="bg-green-50 border border-green-200 rounded p-3">
          <p class="text-sm text-green-700 font-medium mb-2">
            ✅ ${result.count} elementos encontrados
          </p>
          <div class="space-y-1">
            ${result.samples.slice(0, 3).map(sample => `
              <div class="text-xs bg-white p-2 rounded border border-green-100">
                ${sample.text.substring(0, 80)}${sample.text.length > 80 ? '...' : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `;
      showToast(`Selector válido: ${result.count} elementos`, 'success');
    } else {
      resultDiv.innerHTML = `
        <div class="bg-red-50 border border-red-200 rounded p-3">
          <p class="text-sm text-red-700">❌ No se encontraron elementos con este selector</p>
        </div>
      `;
      showToast('Selector no encontró elementos', 'error');
    }
  } catch (error) {
    resultDiv.innerHTML = `
      <div class="bg-red-50 border border-red-200 rounded p-3">
        <p class="text-sm text-red-700">❌ Error: ${error.message}</p>
      </div>
    `;
    showToast(`Error: ${error.message}`, 'error');
  }
}

// ============================================
// Step 3B: Automatic Detection
// ============================================

async function analyzePageForSelectors() {
  elements.analyzeLoading.classList.remove('hidden');
  elements.selectorsContainer.innerHTML = '';
  updateStatus('Analizando...', 'yellow');
  
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: state.url })
    });
    
    const result = await response.json();
    
    // Check for errors
    if (result.error) {
      // Show detailed error message
      elements.selectorsContainer.innerHTML = `
        <div class="col-span-full bg-red-50 border-2 border-red-200 rounded-lg p-6">
          <div class="flex items-start space-x-3">
            <i data-lucide="alert-circle" class="w-6 h-6 text-red-500 flex-shrink-0 mt-1"></i>
            <div class="flex-1">
              <h3 class="text-lg font-semibold text-red-800 mb-2">Error al analizar la página</h3>
              <p class="text-sm text-red-700 mb-3">${result.error}</p>
              ${result.details ? `
                <div class="bg-red-100 rounded p-3 mb-3">
                  <p class="text-xs font-mono text-red-800">${result.details}</p>
                </div>
              ` : ''}
              ${result.details && result.details.includes('HeadlessX is not configured') ? `
                <div class="bg-yellow-50 border border-yellow-200 rounded p-3">
                  <p class="text-sm font-medium text-yellow-800 mb-2">🔧 Configuración requerida:</p>
                  <ol class="text-xs text-yellow-700 space-y-1 list-decimal list-inside">
                    <li>Copia el archivo <code class="bg-yellow-100 px-1 rounded">.env.example</code> a <code class="bg-yellow-100 px-1 rounded">.env</code></li>
                    <li>Edita <code class="bg-yellow-100 px-1 rounded">.env</code> con tus credenciales de HeadlessX</li>
                    <li>Reinicia el servidor con <code class="bg-yellow-100 px-1 rounded">npm start</code></li>
                  </ol>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
      lucide.createIcons();
      showToast('Error de configuración', 'error');
      updateStatus('Error', 'red');
      return;
    }
    
    if (result.selectors && result.selectors.length > 0) {
      state.autoSelectors = result.selectors;
      state.paginationInfo = result.pagination;
      renderAutoSelectors();
      showToast(`${result.totalSelectors} selectores detectados`, 'success');
    } else {
      elements.selectorsContainer.innerHTML = `
        <div class="col-span-full bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6 text-center">
          <i data-lucide="search-x" class="w-12 h-12 text-yellow-500 mx-auto mb-3"></i>
          <h3 class="text-lg font-semibold text-yellow-800 mb-2">No se encontraron selectores</h3>
          <p class="text-sm text-yellow-700 mb-3">
            No se detectaron elementos repetidos en esta página.
          </p>
          <p class="text-xs text-yellow-600">
            Intenta con el flujo manual o prueba con otra URL.
          </p>
        </div>
      `;
      lucide.createIcons();
      showToast('No se encontraron selectores', 'warning');
    }
    
    updateStatus('Listo', 'green');
  } catch (error) {
    elements.selectorsContainer.innerHTML = `
      <div class="col-span-full bg-red-50 border-2 border-red-200 rounded-lg p-6 text-center">
        <i data-lucide="wifi-off" class="w-12 h-12 text-red-500 mx-auto mb-3"></i>
        <h3 class="text-lg font-semibold text-red-800 mb-2">Error de conexión</h3>
        <p class="text-sm text-red-700">
          ${error.message}
        </p>
      </div>
    `;
    lucide.createIcons();
    showToast(`Error: ${error.message}`, 'error');
    updateStatus('Error', 'red');
  } finally {
    elements.analyzeLoading.classList.add('hidden');
  }
}

function renderAutoSelectors() {
  elements.selectorsContainer.innerHTML = state.autoSelectors.map((selector, index) => `
    <div class="selector-card border border-gray-200 rounded-lg p-2 hover:shadow-md transition-all cursor-pointer" data-index="${index}">
      <div class="mb-2">
        <div class="flex items-center space-x-1 mb-1">
          <input 
            type="checkbox" 
            id="selector-${index}"
            class="selector-checkbox rounded"
            data-index="${index}"
            onclick="event.stopPropagation(); toggleAutoSelector(${index})"
          >
          <span class="text-xs text-gray-500 bg-gray-100 px-1 py-0.5 rounded">${selector.count}</span>
        </div>
        <label for="selector-${index}" class="font-mono text-xs font-medium text-gray-800 cursor-pointer block truncate">
          ${selector.selector}
        </label>
        <div class="mt-1">
          <span class="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
            selector.type === 'image' ? 'bg-purple-100 text-purple-800' :
            selector.type === 'link' ? 'bg-blue-100 text-blue-800' :
            selector.type === 'price' ? 'bg-green-100 text-green-800' :
            'bg-gray-100 text-gray-800'
          }">
            ${selector.type}
          </span>
        </div>
      </div>
      
      <div class="preview-collapsed">
        <div class="text-xs text-gray-600 bg-gray-50 rounded px-1.5 py-1 truncate mb-1">
          ${(selector.samples[0]?.text || 'No preview').substring(0, 30)}${(selector.samples[0]?.text || '').length > 30 ? '...' : ''}
        </div>
        <div class="flex items-center justify-center">
          <span class="text-xs text-blue-500">Ver ejemplos</span>
          <i data-lucide="chevron-down" class="w-3 h-3 text-gray-400 ml-1"></i>
        </div>
      </div>
      
      <div class="examples-expanded hidden">
        <div class="space-y-1 mb-2 max-h-24 overflow-y-auto">
          ${selector.samples.map(sample => `
            <div class="text-xs text-gray-600 bg-gray-50 rounded px-1.5 py-1">
              ${sample.text.substring(0, 50)}${sample.text.length > 50 ? '...' : ''}
            </div>
          `).join('')}
        </div>
        <div class="flex items-center justify-center">
          <span class="text-xs text-blue-500">Colapsar</span>
          <i data-lucide="chevron-up" class="w-3 h-3 text-gray-400 ml-1"></i>
        </div>
      </div>
      
      <div class="name-input-container hidden mt-2">
        <input 
          type="text" 
          id="name-${index}"
          placeholder="Nombre del campo"
          class="selector-name w-full px-1.5 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
          onclick="event.stopPropagation()"
          oninput="updateAutoSelectorName(${index}, this.value)"
        >
      </div>
    </div>
  `).join('');
  
  // Add click listeners for expanding
  document.querySelectorAll('.selector-card').forEach(card => {
    card.addEventListener('click', toggleSelectorExamples);
  });
  
  updateVisibleCount();
  lucide.createIcons();
}

function toggleAutoSelector(index) {
  const checkbox = document.getElementById(`selector-${index}`);
  const nameInput = document.getElementById(`name-${index}`);
  const nameContainer = checkbox.closest('.selector-card').querySelector('.name-input-container');
  
  if (checkbox.checked) {
    nameContainer.classList.remove('hidden');
    
    // Auto-suggest name
    const selector = state.autoSelectors[index];
    let suggestedName = '';
    
    if (selector.type === 'price') suggestedName = 'precio';
    else if (selector.type === 'title') suggestedName = 'titulo';
    else if (selector.type === 'image') suggestedName = 'imagen';
    else if (selector.type === 'link') suggestedName = 'enlace';
    else if (selector.type === 'brand') suggestedName = 'marca';
    else if (selector.type === 'rating') suggestedName = 'calificacion';
    else suggestedName = selector.selector.replace(/[.#]/g, '').split(/[-_\s]/)[0];
    
    nameInput.value = suggestedName;
    
    // Add to selected
    state.selectedAutoSelectors.push({
      selector: selector.selector,
      name: suggestedName,
      type: selector.type
    });
  } else {
    nameContainer.classList.add('hidden');
    nameInput.value = '';
    
    // Remove from selected
    state.selectedAutoSelectors = state.selectedAutoSelectors.filter(
      s => s.selector !== state.autoSelectors[index].selector
    );
  }
  
  elements.autoSelectedCount.textContent = state.selectedAutoSelectors.length;
}

function updateAutoSelectorName(index, name) {
  const selector = state.autoSelectors[index];
  const selected = state.selectedAutoSelectors.find(s => s.selector === selector.selector);
  if (selected) {
    selected.name = name;
  }
}

function toggleSelectorExamples(event) {
  const card = event.currentTarget;
  const previewCollapsed = card.querySelector('.preview-collapsed');
  const examplesExpanded = card.querySelector('.examples-expanded');
  
  if (examplesExpanded.classList.contains('hidden')) {
    previewCollapsed.classList.add('hidden');
    examplesExpanded.classList.remove('hidden');
    card.classList.add('ring-2', 'ring-blue-200');
  } else {
    previewCollapsed.classList.remove('hidden');
    examplesExpanded.classList.add('hidden');
    card.classList.remove('ring-2', 'ring-blue-200');
  }
  
  lucide.createIcons();
}

function updateVisibleCount() {
  elements.visibleCount.textContent = state.autoSelectors.length;
  elements.totalCount.textContent = state.autoSelectors.length;
}

// ============================================
// Step 4: Configuration
// ============================================

async function detectPagination() {
  if (!state.paginationInfo) {
    elements.paginationInfo.innerHTML = '<p class="text-blue-700 text-sm">Analizando paginación...</p>';
    
    // If we don't have pagination info yet, we need to analyze
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: state.url })
      });
      
      const result = await response.json();
      state.paginationInfo = result.pagination;
    } catch (error) {
      console.error('Error detecting pagination:', error);
    }
  }
  
  // Display pagination info
  if (state.paginationInfo && state.paginationInfo.found) {
    elements.paginationInfo.innerHTML = `
      <div class="flex items-center space-x-2 mb-2">
        <i data-lucide="check-circle" class="w-4 h-4 text-green-500"></i>
        <p class="text-blue-700 text-sm font-medium">
          Se detectaron ${state.paginationInfo.totalLinks} páginas adicionales
        </p>
      </div>
      <p class="text-blue-600 text-xs">
        El scraping se realizará automáticamente en todas las páginas disponibles.
      </p>
    `;
  } else {
    elements.paginationInfo.innerHTML = `
      <div class="flex items-center space-x-2">
        <i data-lucide="info" class="w-4 h-4 text-blue-500"></i>
        <p class="text-blue-700 text-sm">
          No se detectó paginación. Se scrapeará solo la página actual.
        </p>
      </div>
    `;
  }
  
  lucide.createIcons();
}

// ============================================
// Step 5: Scraping
// ============================================

async function startScraping() {
  state.isScrapingCancelled = false;
  updateStatus('Scraping...', 'yellow');
  
  // Get selectors based on flow
  const selectors = state.selectedFlow === 'manual' 
    ? state.manualSelectors 
    : state.selectedAutoSelectors;
  
  // Get config
  const config = {
    url: state.url,
    selectors: selectors,
    scrapAllPages: elements.scrapeAllPages.checked,
    maxPages: parseInt(elements.maxPagesInput.value) || 10
  };
  
  // Initialize progress
  const startTime = Date.now();
  let elapsedInterval;
  
  // Reset progress
  updateProgress(0, 0, 0, 0);
  elements.activityLog.innerHTML = '';
  
  // Start elapsed time counter
  elapsedInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    elements.elapsedTime.textContent = `${elapsed}s`;
  }, 1000);
  
  try {
    addActivityLog('Iniciando scraping...', 'info');
    
    const response = await fetch('/api/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    
    if (!response.ok) {
      throw new Error('Error en el scraping');
    }
    
    const result = await response.json();
    
    if (state.isScrapingCancelled) {
      addActivityLog('Scraping cancelado por el usuario', 'warning');
      showToast('Scraping cancelado', 'warning');
      goToStep(4);
      return;
    }
    
    state.scrapedData = result.data;
    
    // Update final progress
    updateProgress(100, result.pagesScraped, result.pagesScraped, result.count);
    addActivityLog(`✅ Scraping completado: ${result.count} elementos de ${result.pagesScraped} páginas`, 'success');
    
    showToast(`Scraping completado: ${result.count} elementos`, 'success');
    updateStatus('Completado', 'green');
    
    // Wait a bit then go to results
    setTimeout(() => {
      goToStep(6);
    }, 2000);
    
  } catch (error) {
    addActivityLog(`❌ Error: ${error.message}`, 'error');
    showToast(`Error: ${error.message}`, 'error');
    updateStatus('Error', 'red');
  } finally {
    clearInterval(elapsedInterval);
  }
}

function updateProgress(percentage, processed, total, items) {
  elements.progressBar.style.width = `${percentage}%`;
  elements.progressPercentage.textContent = `${Math.round(percentage)}%`;
  elements.pagesProcessed.textContent = processed;
  elements.pagesTotal.textContent = total;
  elements.itemsExtracted.textContent = items;
}

function addActivityLog(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const colors = {
    info: 'text-blue-600',
    success: 'text-green-600',
    warning: 'text-yellow-600',
    error: 'text-red-600'
  };
  
  const logEntry = document.createElement('div');
  logEntry.className = `text-xs ${colors[type]}`;
  logEntry.textContent = `[${timestamp}] ${message}`;
  
  elements.activityLog.appendChild(logEntry);
  elements.activityLog.scrollTop = elements.activityLog.scrollHeight;
}

function cancelScraping() {
  state.isScrapingCancelled = true;
  addActivityLog('Cancelando scraping...', 'warning');
  showToast('Cancelando...', 'warning');
}

// ============================================
// Step 6: Results
// ============================================

function renderResults() {
  const data = state.scrapedData;
  
  if (!data || data.length === 0) {
    elements.resultsStats.innerHTML = '<p class="text-gray-500">No se encontraron datos.</p>';
    elements.resultsTable.innerHTML = '';
    return;
  }
  
  // Stats
  elements.resultsStats.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-6">
        <div class="flex items-center space-x-2">
          <i data-lucide="database" class="w-4 h-4 text-gray-500"></i>
          <span class="text-sm text-gray-600">${data.length} elementos extraídos</span>
        </div>
        <div class="flex items-center space-x-2">
          <i data-lucide="columns" class="w-4 h-4 text-gray-500"></i>
          <span class="text-sm text-gray-600">${Object.keys(data[0] || {}).length} campos</span>
        </div>
      </div>
      <div class="text-xs text-gray-400">
        ${new Date().toLocaleString()}
      </div>
    </div>
  `;
  
  // Table
  const headers = Object.keys(data[0] || {});
  
  elements.resultsTable.innerHTML = `
    <table class="min-w-full divide-y divide-gray-200">
      <thead class="bg-gray-50">
        <tr>
          ${headers.map(header => `
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              ${header}
            </th>
          `).join('')}
        </tr>
      </thead>
      <tbody class="bg-white divide-y divide-gray-200">
        ${data.slice(0, 50).map(row => `
          <tr class="hover:bg-gray-50">
            ${headers.map(header => `
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                ${row[header] ? 
                  (row[header].startsWith('http') && (row[header].includes('.jpg') || row[header].includes('.png') || row[header].includes('.gif') || row[header].includes('.webp')) ?
                    `<img src="${row[header]}" alt="Image" class="w-16 h-16 object-cover rounded">` :
                  row[header].startsWith('http') ?
                    `<a href="${row[header]}" target="_blank" class="text-blue-500 hover:underline">Link</a>` :
                    `<div class="max-w-xs truncate" title="${row[header]}">${row[header]}</div>`
                  ) : '-'}
              </td>
            `).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>
    ${data.length > 50 ? `
      <div class="p-4 text-center text-sm text-gray-500 bg-gray-50">
        Mostrando 50 de ${data.length} elementos. Exporta para ver todos los datos.
      </div>
    ` : ''}
  `;
  
  lucide.createIcons();
}

// ============================================
// Export
// ============================================

async function exportData() {
  if (!state.scrapedData || state.scrapedData.length === 0) {
    showToast('No hay datos para exportar', 'warning');
    return;
  }
  
  const format = elements.exportFormat.value;
  const filename = `xcrapper_data_${new Date().toISOString().split('T')[0]}`;
  
  try {
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: state.scrapedData,
        format: format,
        filename: filename
      })
    });
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = response.headers.get('Content-Disposition')?.split('filename=')[1]?.replace(/"/g, '') || `export.${format}`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    showToast(`Datos exportados en formato ${format.toUpperCase()}`, 'success');
  } catch (error) {
    showToast(`Error al exportar: ${error.message}`, 'error');
  }
}

// ============================================
// Event Listeners
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  updateStatus('Ready', 'green');
  
  // Navigation
  elements.prevBtn.addEventListener('click', prevStep);
  elements.nextBtn.addEventListener('click', nextStep);
  
  // Step 1
  elements.urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') nextStep();
  });
  
  // Step 2
  elements.flowManual.addEventListener('click', () => selectFlow('manual'));
  elements.flowAuto.addEventListener('click', () => selectFlow('auto'));
  
  // Step 3A
  elements.addSelectorBtn.addEventListener('click', addManualSelector);
  
  // Step 3B
  elements.selectorSearch.addEventListener('input', () => {
    // TODO: Implement search filtering
  });
  
  // Step 4
  elements.scrapeAllPages.addEventListener('change', (e) => {
    if (e.target.checked) {
      elements.pageLimitContainer.classList.add('hidden');
    } else {
      elements.pageLimitContainer.classList.remove('hidden');
    }
  });
  
  // Step 5
  elements.cancelScraping.addEventListener('click', cancelScraping);
  
  // Step 6
  elements.exportBtn.addEventListener('click', exportData);
  
  // Initialize first step
  goToStep(1);
});

// Make functions globally accessible
window.removeManualSelector = removeManualSelector;
window.testManualSelector = testManualSelector;
window.toggleAutoSelector = toggleAutoSelector;
window.updateAutoSelectorName = updateAutoSelectorName;
