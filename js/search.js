/* 站内搜索：搜索框 + 结果面板 */
(function () {
  var form = document.getElementById("search_form");
  var input = document.getElementById("search_value");
  var list = document.getElementById("search_results");
  if (!form || !input || !list) return;

  var MAX_RESULTS = 8;
  var entries = null;
  var loading = null;
  var timer = null;
  var activeIndex = -1;

  function loadIndex() {
    if (entries) return Promise.resolve(entries);
    if (loading) return loading;
    loading = fetch(form.getAttribute("action"), { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("search index unavailable: " + response.status);
        return response.text();
      })
      .then(function (text) {
        var doc = new DOMParser().parseFromString(text, "text/xml");
        var nodes = Array.prototype.slice.call(doc.getElementsByTagName("entry"));
        entries = nodes.map(function (entry) {
          function field(name) {
            var el = entry.getElementsByTagName(name)[0];
            return el ? el.textContent : "";
          }
          return {
            title: field("title").trim(),
            url: field("url").trim(),
            content: field("content").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")
          };
        });
        return entries;
      })
      .catch(function (error) {
        loading = null;
        throw error;
      });
    return loading;
  }

  function closeResults() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    activeIndex = -1;
  }

  function openResults() {
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function renderEmpty(message) {
    list.innerHTML = "";
    var item = document.createElement("li");
    item.className = "nexmoe-search-empty";
    item.textContent = message;
    list.appendChild(item);
    openResults();
  }

  function render(query) {
    list.innerHTML = "";
    if (!query) {
      closeResults();
      return;
    }
    var q = query.toLowerCase();
    var hits = entries
      .filter(function (entry) {
        return (entry.title + " " + entry.content).toLowerCase().indexOf(q) !== -1;
      })
      .sort(function (a, b) {
        var aTitle = a.title.toLowerCase().indexOf(q);
        var bTitle = b.title.toLowerCase().indexOf(q);
        return (aTitle === -1 ? 1 : 0) - (bTitle === -1 ? 1 : 0);
      })
      .slice(0, MAX_RESULTS);

    if (!hits.length) {
      renderEmpty("没有找到相关文章");
      return;
    }

    hits.forEach(function (hit, index) {
      var item = document.createElement("li");
      item.setAttribute("role", "option");
      item.id = "search-option-" + index;

      var link = document.createElement("a");
      link.href = hit.url;
      link.textContent = hit.title;
      item.appendChild(link);

      var snippet = document.createElement("p");
      var at = hit.content.toLowerCase().indexOf(q);
      var start = at > 30 ? at - 30 : 0;
      snippet.textContent = hit.content.slice(start, start + 90).trim() + "…";
      item.appendChild(snippet);

      list.appendChild(item);
    });
    openResults();
  }

  function run() {
    var query = input.value.trim();
    if (!query) {
      closeResults();
      return;
    }
    loadIndex()
      .then(function () {
        render(query);
      })
      .catch(function () {
        renderEmpty("搜索索引未就绪，请稍后再试");
      });
  }

  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    run();
  });

  input.addEventListener("keydown", function (event) {
    var options = list.querySelectorAll("li[role='option']");
    if (!options.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % options.length;
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + options.length) % options.length;
    } else if (event.key === "Enter") {
      event.preventDefault();
      var target = options[activeIndex === -1 ? 0 : activeIndex];
      var link = target && target.querySelector("a");
      if (link) window.location.href = link.getAttribute("href");
      return;
    } else if (event.key === "Escape") {
      closeResults();
      return;
    } else {
      return;
    }
    options.forEach(function (option, index) {
      option.classList.toggle("is-active", index === activeIndex);
    });
    input.setAttribute("aria-activedescendant", "search-option-" + activeIndex);
  });

  document.addEventListener("click", function (event) {
    if (!list.hidden && !list.contains(event.target) && event.target !== input) closeResults();
  });
})();
