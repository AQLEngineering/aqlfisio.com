(() => {
  const now=new Date();
  if(now.getMonth()!==11 && !(now.getMonth()===0 && now.getDate()<=6))return;
  const logo=document.querySelector('header a.brand > img');
  if(!logo)return;
  // Same hat paths, eight star positions and timing as the AQL Fisio intro.
  const stars=[[39,67,13],[77,-9,7],[183,-29,11],[233,81,8],[247,159,14],[12,151,7],[204,114,5],[54,118,5]];
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','aql-xmas-overlay');
  svg.setAttribute('viewBox','0 0 256 256');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('focusable','false');
  svg.innerHTML=`
    <defs>
      <linearGradient id="aql-site-xmas-velvet" x1="0" y1="0" x2=".9" y2=".65"><stop stop-color="#ff7370"/><stop offset=".48" stop-color="#ef233c"/><stop offset="1" stop-color="#990f30"/></linearGradient>
      <linearGradient id="aql-site-xmas-fur" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".6" stop-color="#fffaf4"/><stop offset="1" stop-color="#bdd9ee"/></linearGradient>
    </defs>
    <g transform="rotate(-12 128 30)"><g class="aql-xmas-santa">
      <path fill="url(#aql-site-xmas-velvet)" d="M78 26Q103 -46 150 -45C187 -45 208 -6 201 43L190 47Q177 8 153 3L177 33Z"/>
      <path fill="#8b0a32" opacity=".55" d="M171 23Q147 -5 164 -23Q157 -6 186 9Q169 -9 171 23Z"/>
      <path fill="#ffaca1" opacity=".55" d="M93 9Q115 -36 149 -37Q120 -29 106 5Z"/>
      <g fill="url(#aql-site-xmas-fur)"><path d="M70 24Q69 13 80 10C107 0 151 1 176 13Q186 17 183 30L181 38Q178 46 167 42Q126 28 82 40Q70 43 70 33Z"/><circle cx="197" cy="45" r="16"/></g>
      <circle cx="192" cy="40" r="6" fill="white"/>
    </g></g>`;
  for(const [i,[x,y,radius]] of stars.entries()){
    const group=document.createElementNS(ns,'g');
    group.setAttribute('transform',`translate(${x} ${y}) scale(${radius/10})`);
    const star=document.createElementNS(ns,'path');
    star.setAttribute('class','aql-xmas-star');
    star.setAttribute('fill',i%3?'#ffe177':'#a2f4fb');
    star.setAttribute('stroke',i%3?'#a16a08':'#188d9f');
    star.setAttribute('stroke-width','.8');
    star.setAttribute('d','M0 -12C1 -3 3 -1 10 0C3 1 1 3 0 12C-1 3 -3 1 -10 0C-3 -1 -1 -3 0 -12Z');
    star.style.animationDelay=`${1.1+(i*.53)%1.8}s`;
    group.append(star);svg.append(group);
  }
  const cover=document.createElement('span');
  cover.className='aql-xmas-mark';
  logo.before(cover);cover.append(logo,svg);
})();
