/* База «Желтые Ворота» — живой блок: config, статус работы, карта/маршрут.
   Дефолты зашиты: если config.json не загрузится, сайт работает как есть. */

(function () {
  "use strict";

  var DEFAULT_SCHEDULE = [
    { days: [1, 2, 3, 4, 5], open: "07:30", close: "15:00" },
    { days: [6], open: "07:30", close: "13:00" }
  ];
  var MAP_CENTER = { lat: 52.73156, lon: 41.41851, query: "Тамбов, Ипподромная улица, 4Б" };

  function $(sel) { return document.querySelector(sel); }

  function applyConfig(cfg) {
    if (cfg.phones && cfg.phones.length) {
      document.querySelectorAll("[data-phone-idx]").forEach(function (el) {
        var p = cfg.phones[+el.getAttribute("data-phone-idx")];
        if (!p) return;
        el.textContent = p.label;
        el.setAttribute("href", "tel:" + p.tel);
      });
      var mCall = $(".m-call");
      if (mCall) {
        var mp = cfg.phones.filter(function (p) { return p.mobile; })[0] ||
                 cfg.phones.filter(function (p) { return (p.tel || "").indexOf("+79") === 0; })[0] ||
                 cfg.phones[0];
        if (mp) mCall.setAttribute("href", "tel:" + mp.tel);
      }
    }

    if (cfg.email) {
      document.querySelectorAll("[data-email]").forEach(function (a) {
        a.textContent = cfg.email;
        a.setAttribute("href", "mailto:" + cfg.email);
      });
    }

    if (cfg.price && cfg.price.url) {
      ["#price-link", "#price-link-mobile"].forEach(function (sel) {
        var a = $(sel);
        if (a) a.setAttribute("href", cfg.price.url);
      });
    }

    if (cfg.hours && cfg.hours.length) {
      var rows = cfg.hours.map(function (h) {
        return "<tr><td>" + h.days + "</td><td>" + h.time + "</td></tr>";
      }).join("");
      $("#hours").innerHTML = rows;
    }

    if (cfg.map) {
      Object.assign(MAP_CENTER, cfg.map);
      applyMap();
    }
    updateStatus(cfg.schedule || DEFAULT_SCHEDULE);
  }

  // Координаты/адрес из config обновляют карту, ярлык и ссылку «Проложить маршрут».
  function applyMap() {
    var frame = $("#map-frame");
    if (frame) {
      frame.src = "https://yandex.ru/map-widget/v1/?ll=" +
        MAP_CENTER.lon + "%2C" + MAP_CENTER.lat + "&z=17&mode=map&pt=" +
        MAP_CENTER.lon + "%2C" + MAP_CENTER.lat;
    }
    var tag = $("#map-tag");
    if (tag && MAP_CENTER.query) {
      tag.textContent = MAP_CENTER.query.replace(/^Тамбов[,\s]*/i, "");
    }
    var route = $("#route-yandex");
    if (route) {
      route.href = "https://yandex.ru/maps/?rtext=~" +
        MAP_CENTER.lat + "%2C" + MAP_CENTER.lon + "&rtt=auto";
    }
  }

  function toMin(t) {
    var p = t.split(":");
    return (+p[0]) * 60 + (+p[1]);
  }

  function updateStatus(schedule) {
    var el = $("#status");
    var txt = $("#status-text");
    if (!el || !txt) return;
    var now = new Date();
    var day = now.getDay(); // 0 — вс
    var mins = now.getHours() * 60 + now.getMinutes();
    var isOpen = false;
    var closesAt = null;

    schedule.forEach(function (s) {
      if (s.days.indexOf(day) === -1) return;
      if (mins >= toMin(s.open) && mins < toMin(s.close)) {
        isOpen = true;
        closesAt = toMin(s.close);
      }
    });

    el.classList.add(isOpen ? "is-open" : "is-closed");
    if (isOpen) {
      var left = closesAt - mins;
      txt.textContent = left <= 60
        ? "Сейчас открыто — закрывается через " + left + " мин"
        : "Сейчас открыто";
    } else {
      txt.textContent = "Сейчас закрыто — звоните в часы работы";
    }
  }

  // Появление блоков при прокрутке.
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (n) { n.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (n) { io.observe(n); });

    // Страховка: блок мог оказаться уже пройденным прокруткой (страница
    // открылась не с начала или прокрутка перепрыгнула через него) — показываем.
    function revealPassed() {
      items.forEach(function (n) {
        if (!n.classList.contains("is-visible") && n.getBoundingClientRect().top < window.innerHeight) {
          n.classList.add("is-visible");
          io.unobserve(n);
        }
      });
    }
    window.addEventListener("scroll", revealPassed, { passive: true });
    window.addEventListener("load", revealPassed);
    revealPassed();
  }

  function initYear() {
    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initReveal();
    initYear();
    fetch("config.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) { if (cfg) applyConfig(cfg); })
      .catch(function () { updateStatus(DEFAULT_SCHEDULE); });
  });
})();
