// Keep the approved demo illustrations in the generated feature pages.
const visuals = {
  "agenda-clinica": {
    "section": "Organize marcações e alterações",
    "figures": [
      "<figure class=\"preview-figure\"><div class=\"device-art\"><div class=\"tablet\"><img width=\"1248\" height=\"812\" src=\"/assets/agenda-clinica-demo-tablet-7c1fc04d.webp\" fetchpriority=\"high\" alt=\"Vista diária da agenda de uma clínica fictícia, com profissionais em colunas e marcações identificadas por cores.\"></div></div><figcaption class=\"tablet-caption\">Agenda por profissional · Demonstração com dados fictícios</figcaption></figure>",
      "<figure class=\"preview-figure\"><div class=\"booking-frame\"><img width=\"1099\" height=\"612\" src=\"/assets/agenda-clinica-demo-detalhe-59688fa5.webp\" loading=\"lazy\" decoding=\"async\" alt=\"Formulário de nova marcação na demonstração: data e utente à esquerda, disponibilidade e próximas consultas do profissional à direita.\"></div><figcaption>Nova marcação · Demonstração com dados fictícios</figcaption></figure>"
    ]
  },
  "processo-clinico": {
    "section": "Documente o trabalho clínico",
    "figures": [
      "<figure class=\"preview-figure\"><div class=\"device-art\"><div class=\"tablet\"><img width=\"1357\" height=\"929\" src=\"/assets/processo-clinico-demo-tablet-0e3863f0.webp\" fetchpriority=\"high\" alt=\"Registo clínico com mapa corporal, avaliação funcional e opções da sessão.\"></div></div><figcaption class=\"tablet-caption\">Mapa corporal e dados da sessão · Demonstração com dados fictícios</figcaption></figure>",
      "<figure class=\"preview-figure\"><div class=\"booking-frame\"><img width=\"614\" height=\"568\" src=\"/assets/processo-clinico-demo-detalhe-b00fcc1e.webp\" loading=\"lazy\" decoding=\"async\" alt=\"Janela de notas de uma consulta fictícia, com observações, escala de dor e registo estruturado SOAP.\"></div><figcaption>Notas da sessão e registo SOAP · Demonstração com dados fictícios</figcaption></figure>"
    ]
  },
  "exercicios-terapeuticos": {
    "section": "Prepare um programa para cada utente",
    "figures": [
      "<figure class=\"preview-figure\"><div class=\"device-art\"><div class=\"tablet\"><img width=\"1024\" height=\"650\" src=\"/assets/exercicios-terapeuticos-demo-tablet-cc411d4b.webp\" fetchpriority=\"high\" alt=\"Portal do utente em modo demo, com as posições dos exercícios Marcha sentado e Sentar e levantar.\"></div></div><figcaption class=\"tablet-caption\">Plano domiciliário no portal do utente · Demonstração com dados fictícios</figcaption></figure>",
      "<figure class=\"preview-figure\"><div class=\"booking-frame\"><img width=\"993\" height=\"599\" src=\"/assets/exercicios-terapeuticos-demo-detalhe-ffccee7f.webp\" loading=\"lazy\" decoding=\"async\" alt=\"Vista clínica do plano domiciliário com dois exercícios prescritos para um utente fictício.\"></div><figcaption>Exercícios prescritos na ficha clínica · Demonstração com dados fictícios</figcaption></figure>"
    ]
  }
};

module.exports = function withFeatureVisuals(html, slug) {
  const visual = visuals[slug];
  if (!visual) return html;
  const [tablet, detail] = visual.figures;
  const start = html.indexOf('<p class="eyebrow">', html.indexOf('<section class="feature-hero">'));
  const end = html.indexOf('</div></section>', start);
  const titleStart = html.indexOf('<div><h2>'+visual.section+'</h2>');
  const titleEnd = html.indexOf('</div></section>', titleStart);
  if ([start,end,titleStart,titleEnd].some(pos=>pos<0)) throw new Error('Feature visuals target missing: '+slug);
  return (html.slice(0,start)+'<div class="agenda-composition"><div class="hero-title">'+
    html.slice(start,end)+'</div>'+tablet+'</div>'+html.slice(end,titleStart)+
    '<div class="booking-visual"><div class="booking-copy">'+html.slice(titleStart+5,titleEnd)+
    '</div>'+detail+html.slice(titleEnd))
    .replace('</head>','<link rel="stylesheet" href="/assets/feature-visuals-20261209.css"></head>')
    .replace('<body class="aql-feature-page">','<body class="aql-feature-page feature-visuals'+
      (slug==='processo-clinico'?' demo-clinical':'')+'">');
};
