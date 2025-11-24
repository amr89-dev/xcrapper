const express = require("express");
const cors = require("cors");
const axios = require("axios");
const cheerio = require("cheerio");
const { Parser } = require("json2csv");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// HeadlessX configuration
const HEADLESSX_URL = process.env.HEADLESSX_URL;
const HEADLESSX_TOKEN = process.env.HEADLESSX_TOKEN;

// Utility function to make HeadlessX API calls (Browserless)
async function callHeadlessX(endpoint, data = {}) {
  try {
    if (!HEADLESSX_URL || !HEADLESSX_TOKEN) {
      throw new Error(
        "HeadlessX is not configured. Please set HEADLESSX_URL and HEADLESSX_TOKEN in .env file"
      );
    }

    let url, requestData;

    if (endpoint === "html") {
      // Use browserless content endpoint with correct format
      url = `${HEADLESSX_URL}/content`;
      requestData = {
        url: data.url,
        gotoOptions: {
          waitUntil: "networkidle2",
          timeout: data.timeout || 30000,
        },
      };
      
      // DETAILED LOGGING
      console.log(`\n${'='.repeat(80)}`);
      console.log(`🌐 HEADLESSX REQUEST`);
      console.log(`${'='.repeat(80)}`);
      console.log(`📍 Target URL: ${data.url}`);
      console.log(`⏱️  Timeout: ${data.timeout || 30000}ms`);
      console.log(`🔗 HeadlessX Endpoint: ${url}`);
      console.log(`${'='.repeat(80)}\n`);
      
    } else if (endpoint === "screenshot") {
      // Use browserless screenshot endpoint
      url = `${HEADLESSX_URL}/screenshot`;
      requestData = {
        url: data.url,
        options: {
          fullPage: true,
          type: "png",
        },
      };
    } else if (endpoint === "pdf") {
      // Use browserless pdf endpoint
      url = `${HEADLESSX_URL}/pdf`;
      requestData = {
        url: data.url,
        options: {
          format: "A4",
          printBackground: true,
        },
      };
    } else {
      // Generic endpoint
      url = `${HEADLESSX_URL}/${endpoint}`;
      requestData = data;
    }

    // console.log(`🔄 Calling HeadlessX: ${url}`); // Replaced by detailed logging

    const startTime = Date.now();
    const response = await axios.post(url, requestData, {
      params: { token: HEADLESSX_TOKEN },
      headers: { "Content-Type": "application/json" },
      timeout: 60000,
    });
    const duration = Date.now() - startTime;

    // console.log(`✅ HeadlessX response received for ${endpoint}`); // Replaced by detailed logging

    if (endpoint === "html") {
      const htmlLength = response.data?.length || 0;
      console.log(`\n${'='.repeat(80)}`);
      console.log(`✅ HEADLESSX RESPONSE`);
      console.log(`${'='.repeat(80)}`);
      console.log(`⏱️  Duration: ${duration}ms`);
      console.log(`📦 HTML Size: ${(htmlLength / 1024).toFixed(2)} KB`);
      console.log(`📊 Status: ${response.status} ${response.statusText}`);
      console.log(`${'='.repeat(80)}\n`);
    }

    // Normalize response for browserless
    if (endpoint === "html") {
      return { html: response.data };
    }

    return response.data;
  } catch (error) {
    // console.error("❌ HeadlessX API Error:", error.message); // Replaced by detailed logging
    console.error(`\n${'='.repeat(80)}`);
    console.error(`❌ HEADLESSX ERROR`);
    console.error(`${'='.repeat(80)}`);
    console.error(`🔴 Error Message: ${error.message}`);
    if (error.response) {
      console.error(`📊 Status: ${error.response.status}`);
      console.error(`📝 Response: ${JSON.stringify(error.response.data)}`);
    }
    console.error(`${'='.repeat(80)}\n`);

    // If HeadlessX fails, this is a critical error since it's the core of the app
    if (error.code === "ECONNREFUSED") {
      throw new Error(
        "HeadlessX service is not running. Please start HeadlessX with Docker: docker-compose up -d"
      );
    }

    throw new Error(`HeadlessX Error: ${error.message}`);
  }
}

// Route to analyze page and show selector samples
app.post("/api/analyze", async (req, res) => {
  try {
    const { url, focus = [] } = req.body;

    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    console.log(`🔍 Analyzing URL: ${url}`);
    console.log(
      `🎯 Focus areas: ${focus.length > 0 ? focus.join(", ") : "all"}`
    );

    // Get HTML content using HeadlessX
    const result = await callHeadlessX("html", {
      url: url,
      timeout: 30000,
      humanBehavior: true,
      waitForSelector: "body",
    });

    const html = result.html;
    const $ = cheerio.load(html);

    console.log(`📄 HTML content received, length: ${html.length} characters`);

    // Debug: Check if we have basic HTML structure
    console.log(`🔍 Basic HTML check:`, {
      hasBody: $("body").length > 0,
      totalElements: $("*").length,
      elementsWithClass: $("*[class]").length,
      elementsWithId: $("*[id]").length,
      headings: $("h1, h2, h3, h4, h5, h6").length,
      links: $("a").length,
      images: $("img").length,
    });

    // INTELLIGENT SELECTOR DETECTION
    const selectorCounts = new Map();
    const selectorSamples = new Map();

    // Helper function to detect content type
    const detectContentType = (text, selector, tagName) => {
      const lowerText = text.toLowerCase();
      const lowerSelector = selector.toLowerCase();

      // Price detection
      if (
        /[\$€£¥₹]\s*\d+|precio|price|cost|\d+[.,]\d+/.test(lowerText) ||
        /price|precio|cost|amount/.test(lowerSelector)
      ) {
        return "price";
      }

      // Title detection
      if (
        tagName.match(/^h[1-6]$/) ||
        /title|titulo|name|nombre|heading/.test(lowerSelector) ||
        (text.length > 10 && text.length < 150 && !/\d+/.test(text))
      ) {
        return "title";
      }

      // Image detection
      if (tagName === "img" || /img|image|photo|foto/.test(lowerSelector)) {
        return "image";
      }

      // Link detection
      if (tagName === "a" || /link|enlace|url/.test(lowerSelector)) {
        return "link";
      }

      // Description detection
      if (
        /desc|description|summary|content/.test(lowerSelector) ||
        (text.length > 50 && text.length < 500)
      ) {
        return "description";
      }

      // Brand detection
      if (/brand|marca|manufacturer/.test(lowerSelector)) {
        return "brand";
      }

      // Rating detection
      if (
        /rating|star|score|calificacion/.test(lowerSelector) ||
        /★+|\d+\/\d+|\d+\.\d+\s*(stars?|estrellas?)/.test(lowerText)
      ) {
        return "rating";
      }

      return "text";
    };

    // Smart selector generation - focus on meaningful selectors
    const generateSmartSelectors = ($, elem) => {
      const $elem = $(elem);
      const classes = $elem.attr("class");
      const id = $elem.attr("id");
      const tagName = elem.tagName.toLowerCase();
      const selectors = [];

      // Semantic HTML elements (always include)
      if (["h1", "h2", "h3", "h4", "h5", "h6"].includes(tagName)) {
        selectors.push(tagName);
      }

      // ID selectors (usually unique but check anyway)
      if (id) {
        selectors.push(`#${id}`);
      }

      // Meaningful class selectors only
      if (classes) {
        const classArray = classes.split(" ").filter((c) => {
          // Filter out utility classes and keep semantic ones
          return (
            c.length > 2 &&
            !c.match(
              /^(w-|h-|p-|m-|text-|bg-|flex|grid|hidden|block|inline|absolute|relative|fixed|top-|left-|right-|bottom-)/
            ) &&
            !c.match(/^(col-|row-|sm:|md:|lg:|xl:)/)
          );
        });

        // Single meaningful classes
        classArray.forEach((className) => {
          if (
            className.match(
              /(title|price|name|brand|rating|star|desc|content|image|photo|link)/i
            )
          ) {
            selectors.push(`.${className}`);
          }
        });

        // Tag + meaningful class combinations
        classArray.forEach((className) => {
          if (
            className.match(
              /(title|price|name|brand|rating|star|desc|content|image|photo|link)/i
            )
          ) {
            selectors.push(`${tagName}.${className}`);
          }
        });
      }

      // Data attributes for modern sites
      const dataTestId = $elem.attr("data-testid");
      if (dataTestId) {
        selectors.push(`[data-testid="${dataTestId}"]`);
      }

      return selectors;
    };

    // Process all elements but be smarter about it
    $("*").each((i, elem) => {
      const $elem = $(elem);
      const text = $elem.text().trim();
      const tagName = elem.tagName.toLowerCase();

      // Skip elements without meaningful content
      if (!text || text.length < 3 || text.length > 1000) return;

      // Generate smart selectors for this element
      const smartSelectors = generateSmartSelectors($, elem);

      smartSelectors.forEach((selector) => {
        try {
          const elements = $(selector);
          const count = elements.length;

          // Only include selectors with 2+ repetitions and meaningful content
          if (count >= 2 && count <= 50) {
            // Avoid overly generic selectors
            const contentType = detectContentType(text, selector, tagName);

            // Skip if we already have a better version of this selector
            if (
              !selectorCounts.has(selector) ||
              selectorCounts.get(selector) < count
            ) {
              selectorCounts.set(selector, count);

              // Get samples
              const samples = [];
              elements.slice(0, 4).each((idx, el) => {
                const $el = $(el);
                let sampleText = $el.text().trim();
                let value = sampleText;

                // Enhanced value extraction
                if (contentType === "image") {
                  value =
                    $el.attr("src") ||
                    $el.attr("data-src") ||
                    $el.find("img").first().attr("src") ||
                    "";
                  sampleText =
                    $el.attr("alt") ||
                    $el.find("img").first().attr("alt") ||
                    "Image";
                } else if (contentType === "link") {
                  value = $el.attr("href") || "";
                  sampleText = sampleText || "Link";
                }

                if (
                  sampleText &&
                  sampleText.length > 2 &&
                  sampleText.length < 200
                ) {
                  samples.push({
                    text: sampleText.substring(0, 120),
                    value: value.substring(0, 200),
                    type: contentType,
                  });
                }
              });

              if (samples.length > 0) {
                selectorSamples.set(selector, {
                  count,
                  samples,
                  type: contentType,
                  priority:
                    contentType === "title"
                      ? 10
                      : contentType === "price"
                      ? 9
                      : contentType === "image"
                      ? 8
                      : contentType === "link"
                      ? 7
                      : 5,
                });
              }
            }
          }
        } catch (e) {
          // Skip invalid selectors
        }
      });
    });

    // Convert to array and remove redundancies
    let detectedSelectors = Array.from(selectorSamples.entries())
      .map(([selector, data]) => ({
        selector,
        count: data.count,
        type: data.type,
        samples: data.samples,
        priority: data.priority,
      }))
      .filter((item) => item.count >= 2 && item.samples.length > 0); // Minimum 2 repetitions

    // Remove redundant selectors (e.g., if we have ".class" don't include "tag.class")
    const uniqueSelectors = [];
    const seenClasses = new Set();

    detectedSelectors.forEach((item) => {
      // Extract base class from selector
      const classMatch = item.selector.match(/\.([a-zA-Z0-9_-]+)/);
      const baseClass = classMatch ? classMatch[1] : null;

      // If it's a simple class selector, add it and mark as seen
      if (
        item.selector.startsWith(".") &&
        !item.selector.includes(" ") &&
        baseClass
      ) {
        if (!seenClasses.has(baseClass)) {
          uniqueSelectors.push(item);
          seenClasses.add(baseClass);
        }
      }
      // If it's a compound selector (tag.class), only add if we haven't seen the class
      else if (baseClass && !seenClasses.has(baseClass)) {
        uniqueSelectors.push(item);
        seenClasses.add(baseClass);
      }
      // For other selectors (IDs, data attributes, etc.), always add
      else if (!baseClass) {
        uniqueSelectors.push(item);
      }
    });

    // Sort by priority and count
    detectedSelectors = uniqueSelectors
      .sort((a, b) => {
        // First sort by priority (higher is better), then by count
        if (a.priority !== b.priority) {
          return b.priority - a.priority;
        }
        return b.count - a.count;
      })
      .slice(0, 20); // Limit to top 20 most relevant

    // Find pagination links for mass scraping
    const paginationInfo = findPaginationLinks($, url, html);

    console.log(`🎯 Found ${detectedSelectors.length} repeated selectors`);

    res.json({
      success: true,
      url: url,
      selectors: detectedSelectors,
      pagination: paginationInfo,
      totalSelectors: detectedSelectors.length,
    });
  } catch (error) {
    console.error("Analysis error:", error);
    res.status(500).json({
      error: "Failed to analyze page",
      details: error.message,
    });
  }
});

// Route to test a manual selector
app.post("/api/test-selector", async (req, res) => {
  try {
    const { url, selector } = req.body;

    if (!url || !selector) {
      return res.status(400).json({ error: "URL and selector are required" });
    }

    console.log(`🔍 Testing manual selector: ${selector} on ${url}`);

    // Get HTML content using HeadlessX
    const result = await callHeadlessX("html", {
      url: url,
      timeout: 30000,
      humanBehavior: true,
      waitForSelector: "body",
    });

    const html = result.html;
    const $ = cheerio.load(html);

    // Test the selector
    const elements = $(selector);
    const count = elements.length;

    if (count === 0) {
      return res.json({
        success: false,
        message: "No elements found with this selector",
        count: 0,
        samples: [],
      });
    }

    // Get samples
    const samples = [];
    elements.slice(0, 5).each((idx, el) => {
      const $el = $(el);
      let text = $el.text().trim();
      let value = text;
      let type = "text";

      // Detect type
      if (el.tagName.toLowerCase() === "img") {
        type = "image";
        value = $el.attr("src") || $el.attr("data-src") || "";
        text = $el.attr("alt") || "Image";
      } else if (el.tagName.toLowerCase() === "a") {
        type = "link";
        value = $el.attr("href") || "";
        text = text || "Link";
      }

      if (text && text.length > 0) {
        samples.push({
          text: text.substring(0, 120),
          value: value.substring(0, 200),
          type,
        });
      }
    });

    res.json({
      success: true,
      selector,
      count,
      samples,
      message: `Found ${count} elements`,
    });
  } catch (error) {
    console.error("Manual selector test error:", error);
    res.status(500).json({
      error: "Failed to test selector",
      details: error.message,
    });
  }
});

// Helper: Detect numeric sequences in links
function detectNumericSequence($) {
  const links = [];
  $('a').each((i, elem) => {
    const text = $(elem).text().trim();
    const href = $(elem).attr('href');
    
    if (!href) return;

    // Detect numbers
    if (/^\d+$/.test(text)) {
      links.push({ number: parseInt(text), href, text, type: 'number' });
    }
    // Detect "Next", "Siguiente", "More", etc.
    // Stricter check: matches the whole string or starts/ends with the word
    const nextPattern = /^(next|siguiente|próxima|prox|more|más|leer más|ver más|cargar más|load more)$/i;
    const symbolPattern = /[→»›]/;
    
    if (nextPattern.test(text) || (symbolPattern.test(text) && text.length < 10)) {
      links.push({ type: 'next', href, text });
    }
  });
  
  // Verify if there is a numeric sequence
  const numbers = links.filter(l => l.type === 'number').map(l => l.number).sort((a,b) => a-b);
  
  // Check for sequence (at least 2 numbers that are sequential or close)
  let hasSequence = false;
  if (numbers.length >= 2) {
    for (let i = 0; i < numbers.length - 1; i++) {
      if (numbers[i+1] - numbers[i] === 1) {
        hasSequence = true;
        break;
      }
    }
  }

  if (hasSequence || links.some(l => l.type === 'next')) {
    return links;
  }
  
  return [];
}

// Helper: Detect URL patterns and extract max page number
function detectUrlPatterns(urls) {
  const patterns = {
    queryPage: /[?&]page=(\d+)/i,
    queryP: /[?&]p=(\d+)/i,
    queryPag: /[?&]pag=(\d+)/i,
    queryOffset: /[?&]offset=(\d+)/i,
    queryStart: /[?&]start=(\d+)/i,
    pathPage: /\/page\/(\d+)/i,
    pathP: /\/p\/(\d+)/i,
    pathPag: /\/pag\/(\d+)/i,
  };
  
  for (const [name, pattern] of Object.entries(patterns)) {
    const pageNumbers = [];
    urls.forEach(url => {
      const match = url.match(pattern);
      if (match) {
        pageNumbers.push(parseInt(match[1]));
      }
    });
    
    if (pageNumbers.length >= 2) {
      // Found pagination pattern - get the maximum page number
      const maxPage = Math.max(...pageNumbers);
      console.log(`📊 Detected pagination pattern: ${name}, max page: ${maxPage}, numbers found: ${pageNumbers.join(', ')}`);
      
      return { 
        pattern: name, 
        maxPage: maxPage,
        detectedPages: pageNumbers.length
      };
    }
  }
  
  return null;
}

// Helper: Resolve URL
function resolveUrl(href, baseUrl) {
  try {
    const baseUrlObj = new URL(baseUrl);
    if (href.startsWith("http")) {
      return href;
    } else if (href.startsWith("/")) {
      return `${baseUrlObj.protocol}//${baseUrlObj.host}${href}`;
    } else if (href.startsWith("?")) {
      return `${baseUrlObj.protocol}//${baseUrlObj.host}${baseUrlObj.pathname}${href}`;
    } else {
      const pathParts = baseUrlObj.pathname.split('/');
      pathParts.pop();
      const newPath = pathParts.join('/') + '/' + href;
      return `${baseUrlObj.protocol}//${baseUrlObj.host}${newPath}`;
    }
  } catch (e) {
    return null;
  }
}

// Helper: Detect Infinite Scroll
function detectInfiniteScroll($, html) {
  const indicators = [
    'data-infinite-scroll',
    'infinite-scroll',
    'lazy-load',
    'load-more',
    'show-more',
    'auto-load'
  ];
  
  // Check attributes and classes
  for (const indicator of indicators) {
    if ($(`[${indicator}]`).length > 0 || $(`[class*="${indicator}"]`).length > 0 || $(`[id*="${indicator}"]`).length > 0) {
      return { type: 'infinite-scroll', method: 'dom-attribute', indicator };
    }
  }
  
  // Check for specific scripts or text content often associated with infinite scroll
  if (html.includes('infinite') && html.includes('scroll')) {
    // Basic heuristic check in scripts
    if ($('script').text().includes('infinite') && $('script').text().includes('scroll')) {
       return { type: 'infinite-scroll', method: 'script-heuristic' };
    }
  }
  
  return null;
}

// Function to find pagination links (Improved)
function findPaginationLinks($, baseUrl, html) {
  const foundLinks = new Set();
  const baseUrlObj = new URL(baseUrl);
  let infiniteScrollDetected = null;
  
  // Strategy 1: Numeric Sequences (High Confidence)
  const numericLinks = detectNumericSequence($);
  if (numericLinks.length > 0) {
    console.log(`📊 Strategy: Numeric Sequence found ${numericLinks.length} links`);
    numericLinks.forEach(link => {
      const fullUrl = resolveUrl(link.href, baseUrl);
      if (fullUrl && fullUrl !== baseUrl) {
        // Verify domain
        try {
          if (new URL(fullUrl).host === baseUrlObj.host) {
            foundLinks.add(fullUrl);
          }
        } catch(e) {}
      }
    });
  }

  // Strategy 2: URL Patterns
  // Collect all links first
  const allHrefs = [];
  $('a').each((i, elem) => {
    const href = $(elem).attr('href');
    if (href) {
      const fullUrl = resolveUrl(href, baseUrl);
      if (fullUrl && fullUrl !== baseUrl) {
        try {
          if (new URL(fullUrl).host === baseUrlObj.host) {
            allHrefs.push(fullUrl);
          }
        } catch(e) {}
      }
    }
  });

  const urlPatternResult = detectUrlPatterns(allHrefs);
  if (urlPatternResult) {
    console.log(`📊 Strategy: URL Pattern (${urlPatternResult.pattern}) - max page ${urlPatternResult.maxPage}`);
    
    // Generate URLs for all pages from 2 to maxPage
    const baseUrlObj = new URL(baseUrl);
    const basePath = baseUrl.split('?')[0]; // Remove existing query params
    
    for (let page = 2; page <= urlPatternResult.maxPage; page++) {
      let pageUrl;
      
      // Generate URL based on detected pattern
      if (urlPatternResult.pattern.startsWith('query')) {
        // Query parameter style: ?page=2
        const separator = basePath.includes('?') ? '&' : '?';
        const paramName = urlPatternResult.pattern === 'queryPage' ? 'page' :
                         urlPatternResult.pattern === 'queryP' ? 'p' :
                         urlPatternResult.pattern === 'queryPag' ? 'pag' :
                         urlPatternResult.pattern === 'queryOffset' ? 'offset' :
                         'start';
        pageUrl = `${basePath}${separator}${paramName}=${page}`;
      } else {
        // Path style: /page/2
        const pathSuffix = urlPatternResult.pattern === 'pathPage' ? `/page/${page}` :
                          urlPatternResult.pattern === 'pathP' ? `/p/${page}` :
                          `/pag/${page}`;
        pageUrl = `${basePath}${pathSuffix}`;
      }
      
      foundLinks.add(pageUrl);
    }
    
    console.log(`📄 Generated ${foundLinks.size} page URLs (pages 2-${urlPatternResult.maxPage})`);
  }

  // Strategy 3: CSS Selectors (Fallback)
  if (foundLinks.size === 0) {
    console.log('📊 Strategy: Fallback to CSS Selectors');
    const paginationSelectors = [
      'a[href*="page"]', 'a[href*="p="]', 'a[href*="pagina"]', 'a[href*="pag="]',
      ".pagination a", ".pager a", ".page-numbers a",
      'a[href*="offset"]', 'a[href*="start"]', 'a[href*="from="]',
      ".next", ".siguiente", 'a[rel="next"]',
      'a[aria-label*="Next"]', 'a[aria-label*="Siguiente"]',
      'a[class*="next"]', 'a[class*="pagination"]',
      'li.page-item a', 'nav a[href*="page"]'
    ];

    // Exclude patterns
    const excludePatterns = [
      "/politica", "/condiciones", "/terminos", "/about", "/contact", 
      "/garantia", "/devolucion", "/despacho", "/pago", "/sobre", 
      "/tratamiento", "/proteccion", "/privacidad", "/cookies", "/ayuda", "/faq"
    ];

    paginationSelectors.forEach((selector) => {
      $(selector).each((i, elem) => {
        const href = $(elem).attr("href");
        if (href) {
          const fullUrl = resolveUrl(href, baseUrl);
          if (fullUrl && fullUrl !== baseUrl) {
             try {
               const linkUrl = new URL(fullUrl);
               if (linkUrl.host === baseUrlObj.host) {
                 const isExcluded = excludePatterns.some(p => linkUrl.pathname.toLowerCase().includes(p));
                 if (!isExcluded) {
                   foundLinks.add(fullUrl);
                 }
               }
             } catch(e) {}
          }
        }
      });
    });
  }

  // Strategy 4: Infinite Scroll Detection
  if (foundLinks.size === 0) {
     infiniteScrollDetected = detectInfiniteScroll($, html);
     if (infiniteScrollDetected) {
       console.log(`📊 Strategy: Infinite Scroll detected (${infiniteScrollDetected.method})`);
     }
  }

  return {
    found: foundLinks.size > 0 || !!infiniteScrollDetected,
    count: foundLinks.size,
    links: Array.from(foundLinks).slice(0, 20),
    totalLinks: foundLinks.size,
    infiniteScroll: infiniteScrollDetected
  };
}

// Debug endpoint for pagination
app.post("/api/debug-pagination", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL is required" });

    const result = await callHeadlessX("html", {
      url: url,
      timeout: 30000,
      humanBehavior: true,
      waitForSelector: "body",
    });

    const $ = cheerio.load(result.html);
    const numericLinks = detectNumericSequence($);
    
    const allHrefs = [];
    $('a').each((i, elem) => {
      const href = $(elem).attr('href');
      if (href) allHrefs.push(resolveUrl(href, url));
    });
    const urlPatterns = detectUrlPatterns(allHrefs.filter(u => u));
    const infiniteScroll = detectInfiniteScroll($, result.html);

    res.json({
      numericSequence: {
        found: numericLinks.length > 0,
        links: numericLinks
      },
      urlPatterns: {
        found: !!urlPatterns,
        pattern: urlPatterns?.pattern,
        count: urlPatterns?.urls.length
      },
      infiniteScroll: {
        found: !!infiniteScroll,
        details: infiniteScroll
      },
      totalLinks: allHrefs.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// New endpoint for scraping with infinite scroll support
app.post("/api/scrape-with-scroll", async (req, res) => {
  try {
    const {
      url,
      selectors,
      maxScrolls = 10,
      scrollDelay = 2000,
    } = req.body;

    if (!url || !selectors || selectors.length === 0) {
      return res.status(400).json({ error: "URL and selectors are required" });
    }

    console.log(`🚀 Starting infinite scroll scraping for: ${url}`);
    console.log(`📋 Max scrolls: ${maxScrolls}, Delay: ${scrollDelay}ms`);

    // Use HeadlessX with scroll capability
    const result = await callHeadlessX("html", {
      url: url,
      timeout: 60000,
      humanBehavior: true,
      waitForSelector: "body",
    });

    let $ = cheerio.load(result.html);
    let allData = [];
    let previousCount = 0;
    let scrollCount = 0;
    let noNewContentCount = 0;

    // Initial extraction
    const initialData = scrapeDataFromPage($, selectors, 1000);
    allData = allData.concat(initialData);
    previousCount = allData.length;
    
    console.log(`📊 Initial extraction: ${initialData.length} items`);

    // For now, we'll use the initial page content
    // In a future update, we can add actual scrolling via HeadlessX API
    // This would require HeadlessX to support scroll actions
    
    console.log(`🎉 Scraping completed: ${allData.length} total items`);

    res.json({
      success: true,
      url: url,
      data: allData,
      count: allData.length,
      scrollsPerformed: scrollCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Infinite scroll scraping error:", error);
    res.status(500).json({
      error: "Failed to scrape with infinite scroll",
      details: error.message,
    });
  }
});

// Route to scrape selected elements across multiple pages
app.post("/api/scrape", async (req, res) => {
  try {
    const {
      url,
      selectors,
      maxItems = 50,
      scrapAllPages = false,
      maxPages = 50,
    } = req.body;

    if (!url || !selectors || selectors.length === 0) {
      return res.status(400).json({ error: "URL and selectors are required" });
    }

    console.log(`🚀 Starting scraping process for: ${url}`);
    console.log(`📋 Selectors received:`, JSON.stringify(selectors, null, 2));
    console.log(`🔄 Scrape all pages: ${scrapAllPages}, Max pages: ${maxPages}`);

    let allScrapedData = [];
    let currentPage = 1;
    let hasMorePages = true;
    let scrapingMethod = 'single-page';

    // Determine base URL and pagination style
    const baseUrlObj = new URL(url);
    const basePath = url.split('?')[0];
    
    while (hasMorePages && currentPage <= maxPages) {
      // Construct URL for current page
      let currentUrl;
      if (currentPage === 1) {
        currentUrl = url; // Use original URL for first page
      } else {
        // Generate page URL - try common patterns
        const separator = basePath.includes('?') ? '&' : '?';
        currentUrl = `${basePath}${separator}page=${currentPage}`;
      }

      console.log(`\n${'='.repeat(80)}`);
      console.log(`📄 SCRAPING PAGE ${currentPage}`);
      console.log(`${'='.repeat(80)}`);
      console.log(`� URL: ${currentUrl}`);
      console.log(`${'='.repeat(80)}\n`);

      try {
        // Get HTML content
        const result = await callHeadlessX("html", {
          url: currentUrl,
          timeout: 30000,
          humanBehavior: true,
          waitForSelector: "body",
        });

        const html = result.html;
        const $ = cheerio.load(html);

        // Extract data from current page
        const pageData = scrapeDataFromPage($, selectors, maxItems);
        
        console.log(`✅ Page ${currentPage}: Extracted ${pageData.length} items`);

        // If no data found, we've reached the end
        if (pageData.length === 0) {
          console.log(`🛑 No items found on page ${currentPage} - stopping`);
          hasMorePages = false;
          break;
        }

        allScrapedData = allScrapedData.concat(pageData);

        // Check if we should continue to next page
        if (!scrapAllPages) {
          // Single page mode
          hasMorePages = false;
        } else {
          // Check if there's a "next" button or link
          const hasNext = $('a[rel="next"]').length > 0 ||
                         $('a:contains("Next")').length > 0 ||
                         $('a:contains("Siguiente")').length > 0 ||
                         $('a:contains("›")').length > 0 ||
                         $('a:contains("»")').length > 0 ||
                         $(`.pagination a[href*="page=${currentPage + 1}"]`).length > 0 ||
                         $(`.pagination a[href*="p=${currentPage + 1}"]`).length > 0;

          if (!hasNext) {
            console.log(`🛑 No "next" link found on page ${currentPage} - stopping`);
            hasMorePages = false;
          } else {
            console.log(`➡️  "Next" link found - continuing to page ${currentPage + 1}`);
            currentPage++;
            
            // Add delay between pages
            if (hasMorePages) {
              console.log(`⏳ Waiting 2 seconds before next page...`);
              await new Promise((resolve) => setTimeout(resolve, 2000));
            }
          }
        }

      } catch (pageError) {
        console.error(`❌ Error scraping page ${currentPage}:`, pageError.message);
        
        // If it's a 404 or similar, we've reached the end
        if (pageError.message.includes('404') || pageError.message.includes('not found')) {
          console.log(`� Page ${currentPage} not found - stopping`);
          hasMorePages = false;
        } else {
          // For other errors, stop to avoid infinite loops
          hasMorePages = false;
        }
      }
    }

    const totalPages = currentPage === 1 && !scrapAllPages ? 1 : currentPage - (hasMorePages ? 0 : 1);
    scrapingMethod = totalPages > 1 ? 'sequential-pagination' : 'single-page';

    console.log(`\n${'='.repeat(80)}`);
    console.log(`🎉 SCRAPING COMPLETED`);
    console.log(`${'='.repeat(80)}`);
    console.log(`📊 Total items: ${allScrapedData.length}`);
    console.log(`📄 Pages scraped: ${totalPages}`);
    console.log(`🔧 Method: ${scrapingMethod}`);
    console.log(`${'='.repeat(80)}\n`);

    res.json({
      success: true,
      url: url,
      data: allScrapedData,
      count: allScrapedData.length,
      pagesScraped: totalPages,
      scrapingMethod: scrapingMethod,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Scraping error:", error);
    res.status(500).json({
      error: "Failed to scrape data",
      details: error.message,
    });
  }
});

// Function to scrape data from a single page
function scrapeDataFromPage($, selectors, maxItems) {
  console.log(
    `📊 scrapeDataFromPage called with ${selectors.length} selectors`
  );
  selectors.forEach((s) => {
    console.log(
      `  - Selector: ${s.selector}, Name: ${s.name}, Type: ${s.type}`
    );
    const found = $(s.selector).length;
    console.log(`    Found ${found} elements`);
  });

  const scrapedData = [];
  const maxItemsToScrape = Math.min(maxItems, 100);

  // Find all container elements that might hold the data
  const containers = new Set();

  // First, try to find common container patterns
  selectors.forEach((selectorInfo) => {
    $(selectorInfo.selector).each((i, elem) => {
      let container = $(elem)
        .closest(
          '[class*="product"], [class*="item"], [class*="listing"], [class*="card"]'
        )
        .first();
      if (container.length === 0) {
        container = $(elem).parent();
      }
      if (container.length > 0) {
        containers.add(container[0]);
      }
    });
  });

  // Simplified approach: try to match elements by index
  console.log(`🔍 Trying simplified extraction approach`);

  // Get the maximum number of elements from any selector
  let maxElements = 0;
  selectors.forEach((s) => {
    const count = $(s.selector).length;
    if (count > maxElements) maxElements = count;
  });

  console.log(`📈 Max elements found: ${maxElements}`);

  // Extract data by matching indices
  for (let i = 0; i < Math.min(maxElements, maxItemsToScrape); i++) {
    const item = {};
    let hasData = false;

    selectors.forEach((selectorInfo) => {
      const elements = $(selectorInfo.selector);
      if (elements.length > i) {
        const elem = elements.eq(i);
        let value = "";

        if (selectorInfo.type === "image") {
          value =
            elem.attr("src") ||
            elem.attr("data-src") ||
            elem.find("img").first().attr("src") ||
            "";
        } else if (selectorInfo.type === "link") {
          value = elem.attr("href") || "";
        } else {
          value = elem.text().trim();
        }

        if (value) {
          item[selectorInfo.name] = value;
          hasData = true;
        }
      }
    });

    if (hasData) {
      scrapedData.push(item);
      console.log(`✅ Item ${i + 1}:`, item);
    }
  }

  console.log(`📦 Total items extracted: ${scrapedData.length}`);

  // If we got data, return it
  if (scrapedData.length > 0) {
    return scrapedData;
  }

  // Otherwise try container-based approach
  console.log(`🔄 Trying container-based approach...`);
  if (containers.size === 0) {
    console.log(`❌ No containers found, returning empty array`);
    return scrapedData;
  } else {
    // Extract data from containers
    Array.from(containers)
      .slice(0, maxItemsToScrape)
      .forEach((container) => {
        const $container = $(container);
        const item = {};
        let hasData = false;

        selectors.forEach((selectorInfo) => {
          const elem = $container.find(selectorInfo.selector).first();
          if (elem.length > 0) {
            let value = "";

            if (selectorInfo.type === "image") {
              value = elem.attr("src") || elem.attr("data-src") || "";
            } else if (selectorInfo.type === "link") {
              value = elem.attr("href") || "";
            } else {
              value = elem.text().trim();
            }

            if (value) {
              item[selectorInfo.name] = value;
              hasData = true;
            }
          }
        });

        if (hasData) {
          scrapedData.push(item);
        }
      });
  }

  return scrapedData;
}

// Route to export data
app.post("/api/export", async (req, res) => {
  try {
    const { data, format = "json", filename = "scraped_data" } = req.body;

    if (!data || !Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ error: "Data array is required" });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const fullFilename = `${filename}_${timestamp}`;

    switch (format.toLowerCase()) {
      case "csv":
        const parser = new Parser();
        const csv = parser.parse(data);

        res.setHeader("Content-Type", "text/csv");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${fullFilename}.csv"`
        );
        res.send(csv);
        break;

      case "xlsx":
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Scraped Data");

        const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${fullFilename}.xlsx"`
        );
        res.send(buffer);
        break;

      case "json":
      default:
        res.setHeader("Content-Type", "application/json");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${fullFilename}.json"`
        );
        res.json(data);
        break;
    }
  } catch (error) {
    console.error("Export error:", error);
    res.status(500).json({
      error: "Failed to export data",
      details: error.message,
    });
  }
});

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    headlessxConfigured: !!(HEADLESSX_URL && HEADLESSX_TOKEN),
  });
});

// Serve the frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 XCrapper server running on port ${PORT}`);
  console.log(
    `📊 HeadlessX configured: ${!!(HEADLESSX_URL && HEADLESSX_TOKEN)}`
  );
  console.log(`🌐 Open http://localhost:${PORT} to start scraping`);
});
