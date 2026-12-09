// Keep the approved tablet illustrations in the generated feature pages.
const tablets = {
  "agenda-clinica": "<figure class=\"preview-figure\"><div class=\"device-art\"><div class=\"tablet\"><img width=\"1248\" height=\"812\" src=\"/assets/agenda-clinica-demo-tablet-7c1fc04d.webp\" fetchpriority=\"high\" alt=\"Vista diária da agenda de uma clínica fictícia, com profissionais em colunas e marcações identificadas por cores.\"></div></div><figcaption class=\"tablet-caption\">Agenda por profissional · Demonstração com dados fictícios</figcaption></figure>",
  "processo-clinico": "<figure class=\"preview-figure\"><div class=\"device-art\"><div class=\"tablet\"><img width=\"1357\" height=\"929\" src=\"/assets/processo-clinico-demo-tablet-0e3863f0.webp\" fetchpriority=\"high\" alt=\"Registo clínico com mapa corporal, avaliação funcional e opções da sessão.\"></div></div><figcaption class=\"tablet-caption\">Mapa corporal e dados da sessão · Demonstração com dados fictícios</figcaption></figure>",
  "exercicios-terapeuticos": "<figure class=\"preview-figure\"><div class=\"device-art\"><div class=\"tablet\"><img width=\"1024\" height=\"650\" src=\"/assets/exercicios-terapeuticos-demo-tablet-cc411d4b.webp\" fetchpriority=\"high\" alt=\"Portal do utente em modo demo, com as posições dos exercícios Marcha sentado e Sentar e levantar.\"></div></div><figcaption class=\"tablet-caption\">Plano domiciliário no portal do utente · Demonstração com dados fictícios</figcaption></figure>"
};

module.exports = function withFeatureVisuals(html, slug) {
  const tablet = tablets[slug];
  if (!tablet) return html;
  const start = html.indexOf('<p class="eyebrow">', html.indexOf('<section class="feature-hero">'));
  const end = html.indexOf('</div></section>', start);
  if (start < 0 || end < 0) throw new Error('Feature visuals target missing: '+slug);
  return (html.slice(0,start)+'<div class="agenda-composition"><div class="hero-title">'+
    html.slice(start,end)+'</div>'+tablet+'</div>'+html.slice(end))
    .replace('</head>','<link rel="stylesheet" href="/assets/feature-visuals-20261209.css"></head>')
    .replace('<body class="aql-feature-page">','<body class="aql-feature-page feature-visuals">');
};
