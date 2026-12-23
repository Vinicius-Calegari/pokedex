// A frente da carta: fundo animado do tipo, arte com profundidade e folha holográfica.
export const vertice = /* glsl */ `
  uniform vec2 uTamanho;
  varying vec2 vUv;
  void main() {
    vUv = position.xy / uTamanho + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const fragmento = /* glsl */ `
  precision highp float;
  uniform sampler2D uArte;
  uniform sampler2D uTexto;
  uniform float uTempo;
  uniform int uTipo;
  uniform vec3 uClaro;
  uniform vec3 uEscuro;
  uniform vec3 uSegundo;
  uniform float uRaro;
  uniform vec2 uGiro;
  uniform float uTemArte;
  uniform float uClarao;
  varying vec2 vUv;

  #define PI 3.14159265
  const float ALTO = 88.0 / 63.0;

  float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 acaso2(vec2 p) { return vec2(acaso(p), acaso(p + 17.3)); }
  float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * ruido(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return s;
  }
  // distância ao centro da célula mais próxima e à segunda (para rochas, cristais, água)
  vec2 celulas(vec2 p, float t) {
    vec2 i = floor(p), f = fract(p);
    float a = 8.0, b = 8.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec2 o = 0.5 + 0.4 * sin(t + 6.2831 * acaso2(i + g));
      float d = length(g + o - f);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return vec2(a, b);
  }
  // pontinhos que sobem (vel > 0) ou caem (vel < 0)
  float particulas(vec2 p, float escala, float vel, float raio, float t) {
    vec2 q = p * escala - vec2(0.0, t * vel);
    vec2 i = floor(q), f = fract(q);
    vec2 o = 0.2 + 0.6 * acaso2(i);
    o.x += 0.15 * sin(t * 2.0 + acaso(i) * 6.28);
    return smoothstep(raio, 0.0, length(f - o)) * step(0.45, acaso(i + 3.1));
  }

  // Um desenho para cada tipo: devolve quanto de "luz" o ponto recebe (0 a 1).
  float padrao(vec2 p, float t) {
    vec2 c = p - vec2(0.5, 0.72);
    float r = length(c), a = atan(c.y, c.x);
    if (uTipo == 0) return 0.5 * smoothstep(0.35, 0.5, abs(fract(r * 9.0 - t * 0.2) - 0.5)) + 0.15 * fbm(p * 4.0);
    if (uTipo == 1) { // fogo: labaredas e brasas
      float n = fbm(vec2(p.x * 5.0, p.y * 3.0 - t * 1.4));
      float chama = smoothstep(0.15, 0.75, n * 1.5 - p.y * 0.75);
      return chama + particulas(p, 11.0, 1.6, 0.16, t);
    }
    if (uTipo == 2) { // água: luz no fundo da piscina e bolhas
      vec2 v = celulas(p * 5.0 + fbm(p * 3.0 + t * 0.2), t);
      return pow(1.0 - clamp(v.y - v.x, 0.0, 1.0), 6.0) * 0.8 + particulas(p, 8.0, 0.5, 0.12, t);
    }
    if (uTipo == 3) { // elétrico: raios
      float s = 0.0;
      for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float x = 0.14 + fi * 0.24 + (fbm(vec2(p.y * 7.0 + fi * 9.0, floor(t * 7.0) + fi)) - 0.5) * 0.42;
        s += (0.006 / (abs(p.x - x) + 0.006)) * step(0.45, acaso(vec2(fi, floor(t * 3.0))));
      }
      return s + 0.2 * smoothstep(0.4, 0.5, abs(fract(a * 7.0 / PI + t * 0.3) - 0.5));
    }
    if (uTipo == 4) { // planta: folhas
      vec2 q = p * 6.0 + vec2(sin(t * 0.7 + p.y * 4.0) * 0.25, t * 0.18);
      vec2 i = floor(q), f = fract(q) - 0.5;
      float ang = acaso(i) * 6.28 + sin(t + acaso(i) * 9.0) * 0.3;
      f = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * f;
      float folha = smoothstep(0.02, -0.02, max(length(f - vec2(0.0, 0.22)), length(f + vec2(0.0, 0.22))) - 0.4);
      return folha * (0.55 + 0.35 * step(abs(f.x), 0.012));
    }
    if (uTipo == 5) { // gelo: cristais e neve
      vec2 v = celulas(p * 4.0, 0.0);
      float faceta = v.x * 0.5 + smoothstep(0.05, 0.0, v.y - v.x) * 0.6;
      return faceta + particulas(p, 10.0, -0.5, 0.13, t) + particulas(p + 0.3, 17.0, -0.8, 0.12, t);
    }
    if (uTipo == 6) { // lutador: linhas de impacto
      float raio = acaso(vec2(floor(a * 26.0 / PI), floor(t * 6.0)));
      return smoothstep(0.55, 1.0, raio) * smoothstep(0.18, 0.6, r) + 0.7 * smoothstep(0.02, 0.0, abs(r - fract(t * 0.6))) * (1.0 - fract(t * 0.6));
    }
    if (uTipo == 7) { // venenoso: bolhas subindo
      float s = 0.0;
      for (int k = 0; k < 2; k++) {
        vec2 q = p * (5.0 + float(k) * 4.0) - vec2(0.0, t * (0.5 + float(k) * 0.3));
        vec2 i = floor(q), f = fract(q) - 0.5;
        float tam = 0.12 + 0.25 * acaso(i + float(k));
        s += smoothstep(0.05, 0.0, abs(length(f) - tam)) * 0.8 + smoothstep(tam, 0.0, length(f)) * 0.25;
      }
      return s;
    }
    if (uTipo == 8) { // terrestre: camadas de areia
      float y = p.y * 9.0 + fbm(vec2(p.x * 3.0 + t * 0.08, p.y * 2.0)) * 3.0;
      return 0.6 * step(0.5, fract(y)) * (0.4 + 0.6 * acaso(vec2(floor(y), 1.0))) + 0.5 * particulas(p, 24.0, -0.4, 0.12, t);
    }
    if (uTipo == 9) { // voador: nuvens e vento
      float nuvem = smoothstep(0.42, 0.85, fbm(vec2(p.x * 2.5 - t * 0.25, p.y * 4.0)));
      float vento = smoothstep(0.72, 0.95, ruido(vec2(p.x * 2.5 - t * 2.5, p.y * 34.0))) * 0.9;
      return nuvem * 0.8 + vento;
    }
    if (uTipo == 10) return smoothstep(0.25, 0.5, abs(fract(r * 7.0 - a / PI * 2.0 - t * 0.5) - 0.5)) * smoothstep(0.02, 0.3, r) * 0.7 + particulas(p, 9.0, 0.2, 0.1, t);
    if (uTipo == 11) { // inseto: colmeia
      vec2 q = p * 9.0;
      vec2 s = vec2(1.0, 1.732);
      vec2 g1 = mod(q, s) - s * 0.5, g2 = mod(q - s * 0.5, s) - s * 0.5;
      vec2 g = dot(g1, g1) < dot(g2, g2) ? g1 : g2;
      float borda = max(abs(g.x), dot(abs(g), vec2(0.5, 0.866)));
      return smoothstep(0.42, 0.48, borda) * 0.7 + 0.5 * smoothstep(0.6, 1.0, sin(t * 2.0 + acaso(floor((q - g) * 3.0)) * 12.0)) * step(borda, 0.42);
    }
    if (uTipo == 12) { // pedra: rochas rachadas
      vec2 v = celulas(p * 4.5, 0.0);
      return smoothstep(0.07, 0.0, v.y - v.x) * 0.75 + max(0.0, 0.8 - v.x) * 0.35 + 0.3 * smoothstep(0.55, 0.8, fbm(p * 16.0));
    }
    if (uTipo == 13) { // fantasma: névoa e almas
      float n = fbm(p * 3.0 + vec2(fbm(p * 2.0 + t * 0.15), -t * 0.2));
      float alma = 0.0;
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        vec2 o = vec2(0.5 + 0.38 * sin(t * 0.5 + fi * 2.1), 0.7 + 0.5 * sin(t * 0.33 + fi * 1.3));
        alma += 0.0025 / (dot(p - o, p - o) + 0.004);
      }
      return smoothstep(0.35, 0.8, n) * 0.7 + alma * 0.6;
    }
    if (uTipo == 14) { // dragão: escamas
      vec2 q = p * 9.0;
      q.x += mod(floor(q.y), 2.0) * 0.5;
      vec2 f = fract(q) - vec2(0.5, 0.0);
      float escama = smoothstep(0.08, 0.0, abs(length(f - vec2(0.0, 0.55)) - 0.55));
      float onda = 0.5 + 0.5 * sin((floor(q.y) + floor(q.x)) * 0.6 - t * 2.0);
      return escama * (0.3 + 0.7 * onda) + 0.18 * onda * f.y;
    }
    if (uTipo == 15) { // sombrio: fumaça e lua
      float lua = smoothstep(0.01, 0.0, length(p - vec2(0.74, 1.08)) - 0.13) * smoothstep(0.0, 0.01, length(p - vec2(0.69, 1.11)) - 0.12);
      return lua + smoothstep(0.45, 0.9, fbm(p * 3.5 + vec2(t * 0.1, -t * 0.25))) * 0.6 + particulas(p, 14.0, 0.15, 0.06, t);
    }
    if (uTipo == 16) { // aço: metal escovado e reflexo
      float escova = ruido(vec2(p.x * 2.0, p.y * 180.0)) * 0.35;
      float reflexo = pow(0.5 + 0.5 * sin((p.x + p.y) * 5.0 - t * 0.9 + uGiro.x * 4.0), 8.0);
      vec2 f = fract(p * 5.0) - 0.5;
      return escova + reflexo * 0.7 + smoothstep(0.07, 0.05, length(f)) * 0.5;
    }
    // fada: estrelas que piscam
    float s = 0.2 * smoothstep(0.4, 0.9, fbm(p * 3.0 + t * 0.1));
    for (int k = 0; k < 2; k++) {
      vec2 q = p * (5.0 + float(k) * 5.0);
      vec2 i = floor(q), f = fract(q) - 0.2 - 0.6 * acaso2(i);
      float pisca = pow(0.5 + 0.5 * sin(t * 3.0 + acaso(i) * 30.0), 3.0);
      s += (0.004 / (abs(f.x * f.y) + 0.004)) * smoothstep(0.35, 0.0, length(f)) * pisca;
    }
    return s;
  }

  vec3 arcoiris(float x) { return 0.5 + 0.5 * cos(6.2831 * (x + vec3(0.0, 0.33, 0.67))); }
  vec3 clarear(vec3 base, vec3 luz) { return 1.0 - (1.0 - base) * (1.0 - clamp(luz, 0.0, 1.0)); }

  float caixa(vec2 p, vec2 meia, float r) {
    vec2 q = abs(p) - meia + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  vec4 arteEm(vec2 uv) {
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
    return texture2D(uArte, uv);
  }

  void main() {
    vec2 p = vec2(vUv.x, vUv.y * ALTO);
    float t = uTempo;

    // fundo: um pouco "atrás" da carta
    vec2 pf = p + uGiro * 0.035;
    vec3 cor = mix(uEscuro, uClaro, smoothstep(0.0, ALTO, pf.y + 0.25 * sin(pf.x * 3.0)));
    cor = mix(cor, uSegundo, smoothstep(0.55, 0.0, length(pf - vec2(1.0, 0.1))) * 0.8);
    float luz = padrao(pf, t);
    cor = clarear(cor, mix(uClaro, vec3(1.0), 0.55) * luz * 0.75);

    // halo atrás do Pokémon
    float halo = length(p - vec2(0.5, 0.72) + uGiro * 0.02);
    cor = clarear(cor, vec3(1.0) * smoothstep(0.55, 0.0, halo) * 0.32);

    // folha holográfica sobre o fundo (mais forte nas raras)
    float faixa = (p.x + p.y * 0.7) * 1.6 + uGiro.x * 1.9 - uGiro.y * 1.3 + fbm(p * 3.0) * 0.5;
    float forca = 0.16 + 0.22 * step(0.5, uRaro);
    float listras = 0.55 + 0.45 * sin((p.x - p.y) * 90.0);
    float inclinada = clamp(length(uGiro) * 1.6, 0.0, 1.0);
    cor = clarear(cor, arcoiris(faixa) * forca * (0.45 + 0.55 * inclinada) * mix(1.0, listras, step(0.5, uRaro)));

    // Pokémon: na frente do fundo, com sombra
    float lado = 0.98;
    vec2 ua = (p - vec2(0.5, 0.69)) / lado + 0.5 - uGiro * 0.04;
    float sombra = arteEm(ua + vec2(-0.012, 0.035)).a;
    cor *= 1.0 - 0.3 * sombra * uTemArte;
    vec4 arte = arteEm(ua);
    vec3 pintada = mix(arte.rgb, vec3(1.0), uClarao);
    cor = mix(cor, pintada, arte.a * uTemArte);

    // faíscas da folha
    vec2 gq = floor(p * 70.0);
    float faisca = step(0.975, acaso(gq)) * pow(0.5 + 0.5 * sin(acaso(gq + 5.0) * 40.0 + uGiro.x * 22.0 + uGiro.y * 17.0 + t * 1.5), 12.0);
    cor += arcoiris(acaso(gq + 9.0)) * faisca * (0.5 + 0.5 * uRaro);

    // reflexo de luz que segue a inclinação
    vec2 foco = vec2(0.5, 0.7) - uGiro * vec2(0.9, 1.1);
    cor = clarear(cor, vec3(1.0) * smoothstep(0.8, 0.0, length(p - foco)) * 0.16 * inclinada);

    // nome, número e tipos
    vec4 texto = texture2D(uTexto, vUv);
    cor = mix(cor, texto.rgb, texto.a);

    // moldura: prata nas comuns, ouro nas lendárias e míticas
    float largura = uRaro > 0.5 ? 0.03 : 0.042;
    float d = caixa(p - vec2(0.5, ALTO * 0.5), vec2(0.5 - largura, ALTO * 0.5 - largura), 0.035);
    float brilho = 0.5 + 0.5 * sin((p.x + p.y) * 4.0 + uGiro.x * 5.0 - uGiro.y * 3.0);
    vec3 metal = uRaro > 0.5
      ? mix(vec3(0.62, 0.43, 0.08), vec3(1.0, 0.93, 0.62), brilho)
      : mix(vec3(0.66, 0.69, 0.74), vec3(0.97, 0.98, 1.0), brilho);
    if (uRaro > 1.5) metal = mix(metal, arcoiris(faixa * 0.6), 0.35);
    cor = mix(cor, metal, smoothstep(-0.002, 0.002, d));
    cor = mix(cor, cor * 0.55, smoothstep(0.004, 0.0, abs(d)));

    // explosão de luz (shiny e evolução)
    cor = mix(cor, vec3(1.0), uClarao * (0.85 - 0.25 * length(p - vec2(0.5, 0.7))));

    gl_FragColor = vec4(cor, 1.0);
  }
`
