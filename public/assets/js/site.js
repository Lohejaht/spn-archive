(function () {
  'use strict';

  if (document.body.dataset.page !== 'archives') return;

  var search = document.getElementById('archive-search');
  var ledger = document.getElementById('archive-ledger');
  var resultCount = document.getElementById('result-count');
  var emptyState = document.getElementById('archive-empty');
  var clearButton = document.getElementById('clear-filters');
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter[data-filter]'));
  var items = Array.prototype.slice.call(document.querySelectorAll('#archive-ledger .ledger-item'));

  if (!search || !ledger || !resultCount || !emptyState || !clearButton) return;

  var activeCategory = 'all';

  function normalize(value) {
    var text = String(value || '');
    if (text.normalize) text = text.normalize('NFKC');
    try {
      text = text.toLocaleLowerCase('zh-CN');
    } catch (error) {
      text = text.toLowerCase();
    }
    return text.replace(/\s+/g, ' ').trim();
  }

  function syncPressed() {
    filterButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.filter === activeCategory ? 'true' : 'false');
    });
  }

  function applyFilters() {
    var terms = normalize(search.value).split(' ').filter(Boolean);
    var visible = 0;

    items.forEach(function (item) {
      var categoryMatches =
        activeCategory === 'all' || item.dataset.category === activeCategory;
      var haystack = item.dataset.search || '';
      var searchMatches = terms.every(function (term) {
        return haystack.indexOf(term) !== -1;
      });
      var show = categoryMatches && searchMatches;
      item.hidden = !show;
      if (show) visible += 1;
    });

    resultCount.textContent = String(visible);
    ledger.hidden = visible === 0;
    emptyState.hidden = visible !== 0;
    clearButton.hidden = !(search.value.trim() || activeCategory !== 'all');
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      activeCategory = button.dataset.filter || 'all';
      syncPressed();
      applyFilters();
    });
  });

  search.addEventListener('input', applyFilters);

  clearButton.addEventListener('click', function () {
    search.value = '';
    activeCategory = 'all';
    syncPressed();
    applyFilters();
    search.focus();
  });

  // Optional deep links: archives/index.html?q=江夜&category=人物档案
  try {
    var params = new URLSearchParams(window.location.search);
    var query = params.get('q');
    var category = params.get('category');
    if (query) search.value = query;
    if (category && filterButtons.some(function (button) { return button.dataset.filter === category; })) {
      activeCategory = category;
    }
  } catch (error) {
    // Older browsers: ignore deep-link parameters.
  }

  syncPressed();
  applyFilters();
})();
