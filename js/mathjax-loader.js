(function () {
  "use strict";

  // Ensure MathJax configuration exists before loading the library
  if (!window.MathJax) {
    window.MathJax = {
      tex: {
        inlineMath: [["$", "$"], ["\\(", "\\)"]],
        displayMath: [["$$", "$$"], ["\\[", "\\]"]]
      }
    };
  }

  // China-friendly CDNs first, international CDN as last fallback
  var CDN_SOURCES = [
    "https://cdn.bootcdn.net/ajax/libs/mathjax/3.2.2/es5/tex-mml-chtml.js",
    "https://cdn.staticfile.net/mathjax/3.2.2/es5/tex-mml-chtml.js",
    "https://registry.npmmirror.com/mathjax/3.2.2/files/es5/tex-mml-chtml.js",
    "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"
  ];

  function loadFrom(index) {
    if (index >= CDN_SOURCES.length) {
      console.error("MathJax failed to load from all configured CDN sources.");
      return;
    }

    var script = document.createElement("script");
    script.async = true;
    script.src = CDN_SOURCES[index];
    script.onerror = function () {
      script.remove();
      loadFrom(index + 1);
    };
    document.head.appendChild(script);
  }

  loadFrom(0);
})();
