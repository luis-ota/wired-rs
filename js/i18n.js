// wired.rs language switch: english by default, portuguese on request

(function () {
  "use strict";

  var STORAGE_KEY = "wired-rs:lang";

  var DICTIONARY = {
    en: {
      "meta.description": "wired layer co. · tools, custom software, and infrastructure. present day, present time.",
      "skip": "skip to content",
      "lang.aria": "language",
      "nav.aria": "sections",
      "nav.method": "method",
      "nav.standard": "standard",
      "nav.manifesto": "manifesto",
      "nav.contact": "contact",
      "nav.menu": "menu",
      "nav.close": "close",
      "cta.talk": "talk to wired layer co.",
      "hero.lead": "tools and custom software, built in layers. from the network to the pixel, in the same stack.",
      "hero.method": "see the method",
      "scene.one": "one",
      "scene.stack": "stack",
      "method.title": "three acts, <b>one stack</b>.",
      "method.lead": "every build crosses the same three layers, in the same order.",
      "method.signal.title": "the <b>signal</b>",
      "method.signal.text": "listen before you build: the problem, the constraints, the people.",
      "method.system.title": "the <b>system</b>",
      "method.system.text": "architecture first: infrastructure, data, and the tool itself.",
      "method.surface.title": "the <b>surface</b>",
      "method.surface.text": "finish last: interface, motion, and the print-quality detail.",
      "method.closing": "signal in. system built. surface out.",
      "standard.title": "every tool, <b>same standard</b>.",
      "standard.lead": "different jobs, same discipline: fast, simple, and built to last.",
      "standard.closing": "one standard. every layer.",
      "standard.image": "Fifteen black and white studies of spherical industrial tanks, laid over each other until they become one.",
      "manifesto.quote": "<span>“be aware that you are</span> <b>connected.”</b>",
      "manifesto.text": "wired layer co. builds software end to end: network, servers, apis, interfaces, and product. every project is a stack, and every layer has to stand on its own for the whole to work. <b>the whole stands on its layers.</b>",
      "contact.title": "have a layer <b>in mind</b>?",
      "contact.connected": "you are connected.",
      "footer.credit": "art direction: wired layer co. ai-generated imagery.",
      "protocol.line": "close the world. open the next.",
      "protocol.sub": "you are not alone. you are part of the wired.",
      "protocol.close": "press esc to return to reality."
    },

    pt: {
      "meta.description": "wired layer co. · ferramentas, software sob medida e infraestrutura. present day, present time.",
      "skip": "pular para o conteúdo",
      "lang.aria": "idioma",
      "nav.aria": "seções",
      "nav.method": "método",
      "nav.standard": "padrão",
      "nav.manifesto": "manifesto",
      "nav.contact": "contato",
      "nav.menu": "menu",
      "nav.close": "fechar",
      "cta.talk": "falar com a wired layer co.",
      "hero.lead": "ferramentas e software sob medida, construídos em camadas. da rede ao pixel, na mesma pilha.",
      "hero.method": "ver o método",
      "scene.one": "uma",
      "scene.stack": "pilha",
      "method.title": "três atos, <b>uma pilha</b>.",
      "method.lead": "toda entrega atravessa as mesmas três camadas, na mesma ordem.",
      "method.signal.title": "o <b>sinal</b>",
      "method.signal.text": "ouvir antes de construir: o problema, as restrições, as pessoas.",
      "method.system.title": "o <b>sistema</b>",
      "method.system.text": "arquitetura primeiro: infraestrutura, dados e a ferramenta em si.",
      "method.surface.title": "a <b>superfície</b>",
      "method.surface.text": "acabamento por último: interface, movimento e o detalhe de gráfica.",
      "method.closing": "sinal entra. sistema fica. superfície sai.",
      "standard.title": "toda ferramenta, <b>o mesmo padrão</b>.",
      "standard.lead": "trabalhos diferentes, a mesma disciplina: rápido, simples e feito para durar.",
      "standard.closing": "um padrão. todas as camadas.",
      "standard.image": "Quinze estudos em preto e branco de tanques industriais esféricos, sobrepostos até virarem um só.",
      "manifesto.quote": "<span>“esteja ciente de que você está</span> <b>conectado.”</b>",
      "manifesto.text": "a wired layer co. constrói software de ponta a ponta: rede, servidores, apis, interfaces e produto. cada projeto é uma pilha, e cada camada precisa se sustentar sozinha para o conjunto funcionar. <b>o conjunto se apoia nas camadas.</b>",
      "contact.title": "tem uma camada <b>em mente</b>?",
      "contact.connected": "você está conectado.",
      "footer.credit": "direção de arte: wired layer co. imagens geradas com ia.",
      "protocol.line": "feche o mundo. abra o próximo.",
      "protocol.sub": "você não está sozinho. você faz parte da wired.",
      "protocol.close": "pressione esc para voltar à realidade."
    }
  };

  var current = "en";
  try {
    if (localStorage.getItem(STORAGE_KEY) === "pt") current = "pt";
  } catch (e) {}

  function translate(key) {
    var value = DICTIONARY[current][key];
    return value === undefined ? DICTIONARY.en[key] : value;
  }

  function each(selector, callback) {
    document.querySelectorAll(selector).forEach(callback);
  }

  function apply(lang) {
    current = lang;
    each("[data-i18n]", function (el) { el.textContent = translate(el.dataset.i18n); });
    each("[data-i18n-html]", function (el) { el.innerHTML = translate(el.dataset.i18nHtml); });
    each("[data-i18n-aria]", function (el) { el.setAttribute("aria-label", translate(el.dataset.i18nAria)); });

    var description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute("content", translate("meta.description"));

    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    document.documentElement.setAttribute("data-lang", lang);
    each(".lang-option", function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    });

    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: lang } }));
  }

  each(".lang-option", function (button) {
    button.addEventListener("click", function () {
      if (button.dataset.lang === current) return;
      try { localStorage.setItem(STORAGE_KEY, button.dataset.lang); } catch (e) {}
      apply(button.dataset.lang);
    });
  });

  apply(current);
})();
