/* SPN 档案终端 — homepage record filter.
   Pure client-side lookup over the records already rendered by the static build.
   Keywords match code, title, summary, category, status, classification and the
   short alert note. Full archive bodies are not indexed. */
(function () {
  "use strict";

  var queryRoot = document.getElementById("hd-index");
  var ledger = document.getElementById("hd-ledger");
  if (!queryRoot || !ledger) return;

  var records = Array.prototype.slice.call(ledger.querySelectorAll(".hd-record"));
  if (!records.length) return;

  var input = document.getElementById("hd-search");
  var shownCount = document.getElementById("hd-result-count");
  var reset = document.getElementById("hd-reset");
  var emptyState = document.getElementById("hd-empty");
  var emptyCode = document.getElementById("hd-empty-code");
  var emptyDefault = document.getElementById("hd-empty-default");
  var emptyFilter = document.getElementById("hd-empty-filter");
  var categoryButtons = Array.prototype.slice.call(
    queryRoot.querySelectorAll(".hd-filter[data-filter-group='category']")
  );
  var statusButtons = Array.prototype.slice.call(
    queryRoot.querySelectorAll(".hd-filter[data-filter-group='status']")
  );

  if (!input || !shownCount || !reset || !emptyState || !categoryButtons.length || !statusButtons.length) {
    return;
  }

  var rows = records.map(function (element) {
    return {
      element: element,
      category: element.getAttribute("data-category") || "",
      status: element.getAttribute("data-status") || "",
      search: normalize(element.getAttribute("data-search") || "")
    };
  });

  var state = {
    category: "all",
    status: "all"
  };

  function normalize(value) {
    var text = String(value || "");
    if (text.normalize) text = text.normalize("NFKC");
    try {
      text = text.toLocaleLowerCase("zh-CN");
    } catch (error) {
      text = text.toLowerCase();
    }
    return text.replace(/\s+/g, " ").trim();
  }

  function getTokens() {
    var value = normalize(input.value);
    return value ? value.split(" ") : [];
  }

  function matchesKeywords(row, tokens) {
    for (var i = 0; i < tokens.length; i += 1) {
      if (row.search.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function getValue(button) {
    return button.getAttribute("data-filter-value") || "all";
  }

  function updateGroup(buttons, activeValue, counts) {
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      var value = getValue(button);
      var count = counts[value] || 0;
      button.setAttribute("aria-pressed", value === activeValue ? "true" : "false");
      var counter = button.querySelector(".hd-filter__count");
      if (counter) counter.textContent = String(count).padStart(2, "0");
      var label = button.getAttribute("data-filter-label");
      if (label) button.setAttribute("aria-label", label + "，" + count + " 条");
    }
  }

  function render() {
    var tokens = getTokens();
    var categoryCounts = Object.create(null);
    var statusCounts = Object.create(null);
    var shown = 0;

    // A group's counts respect the keyword and the other group, so each option's
    // number predicts the result of choosing it (including its own "all" option).
    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      var queryOk = matchesKeywords(row, tokens);
      var categoryOk = state.category === "all" || row.category === state.category;
      var statusOk = state.status === "all" || row.status === state.status;

      var visible = queryOk && categoryOk && statusOk;
      row.element.hidden = !visible;
      if (visible) shown += 1;

      if (queryOk && statusOk) {
        categoryCounts[row.category] = (categoryCounts[row.category] || 0) + 1;
        categoryCounts.all = (categoryCounts.all || 0) + 1;
      }
      if (queryOk && categoryOk) {
        statusCounts[row.status] = (statusCounts[row.status] || 0) + 1;
        statusCounts.all = (statusCounts.all || 0) + 1;
      }
    }

    updateGroup(categoryButtons, state.category, categoryCounts);
    updateGroup(statusButtons, state.status, statusCounts);

    shownCount.textContent = String(shown);
    reset.hidden = !(state.category !== "all" || state.status !== "all" || input.value.trim());
    ledger.hidden = shown === 0;
    emptyState.hidden = shown !== 0;

    if (emptyCode) emptyCode.textContent = shown === 0 ? "ARCHIVE EMPTY // NO MATCH" : "ARCHIVE EMPTY // 00";
    if (emptyDefault) emptyDefault.hidden = shown === 0;
    if (emptyFilter) emptyFilter.hidden = shown !== 0;
  }

  function wireGroup(buttons, key) {
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener("click", function (event) {
        state[key] = getValue(event.currentTarget);
        render();
      });
    }
  }

  wireGroup(categoryButtons, "category");
  wireGroup(statusButtons, "status");

  input.addEventListener("input", render);

  reset.addEventListener("click", function () {
    state.category = "all";
    state.status = "all";
    input.value = "";
    render();
    input.focus();
  });

  queryRoot.classList.add("is-ready");
  render();
})();
