// Camada de leitura do Repasse ético: botão Leitura, painel com contexto, origem e
// referências, e rodapé com a assinatura. Fica fora do pacote gerado (assets/).
(() => {
  'use strict';
  if (document.getElementById('sinc-abrir')) return;

  const secoes = [
    ['#e6a23c', 'O que você tem na mão', `
      <p>Cada quadradinho da grade é uma pessoa num feed. Ninguém enxerga a rede inteira: cada pessoa só vê quem está em volta e segue uma regra simples.</p>
      <p>Você escolhe o que circula. O <strong>boato</strong> é fácil de passar: basta ver alguém repassando. A <strong>cortesia</strong> é mais exigente: a pessoa só adere quando uma parte da vizinhança já aderiu.</p>
      <p>Depois você muda uma coisa por vez (quantos vizinhos bastam, quem aparece para quem, onde entra a correção) e observa o que acontece com o conjunto.</p>`],

    ['#c9a6ff', 'De onde vem a ideia', `
      <p>Pense numa fofoca na sala. Ninguém combina nada: cada pessoa conta para quem está ao lado, e em pouco tempo a turma inteira sabe.</p>
      <p>Os matemáticos estudam isso com grades de “células” que mudam conforme as vizinhas, os <strong>autômatos celulares</strong> (von Neumann, anos 1940). O mais famoso é o <strong>Jogo da Vida</strong>, de John Conway, que Martin Gardner apresentou ao público (1970). A lição: regra simples, repetida por muita gente, produz um resultado que ninguém planejou.</p>
      <p>Nas ciências sociais, Thomas Schelling fez o mesmo com um tabuleiro e mostrou que pequenas escolhas de cada um viram um grande padrão no conjunto (1971).</p>
      <p>O <strong>boato</strong> foi tratado como uma epidemia: há quem não sabe, quem espalha e quem já sabe e parou de espalhar (Daley e Kendall, 1964). Na versão de Maki e Thompson (1973), quem espalha perde o interesse quando encontra alguém que já sabe. É a regra do boato aqui.</p>
      <p>Nem tudo passa com um contato só. Mark Granovetter descreveu comportamentos que dependem de <strong>limiar</strong>: a pessoa só entra quando gente suficiente já entrou (1978). Damon Centola e Michael Macy chamaram isso de contágio complexo e mostraram que os atalhos entre pessoas distantes, ótimos para espalhar informação, podem atrapalhar o que precisa de reforço (2007). É a regra da cortesia aqui.</p>`],

    ['#8fd0c4', 'O que observar', `
      <h3 style="--c:#e6a23c">Boato · Postagem</h3>
      <p>Uma pessoa posta e o boato abre em onda. Atrás da onda fica quem já viu e se calou.</p>
      <p class="sinc-tente">Aumente λ: agora são precisos 2 ou 3 vizinhos repassando para alguém repetir. O que acontece com a onda?</p>

      <h3 style="--c:#9db4ff">Boato · Feed</h3>
      <p>O algoritmo põe na frente de cada pessoa gente que está longe. O boato não precisa mais ir de vizinho em vizinho: ele salta.</p>
      <p class="sinc-tente">Compare Círculo e Algoritmo na mesma cena e conte as gerações até o boato chegar ao outro lado.</p>

      <h3 style="--c:#8fd0c4">Boato · Resposta</h3>
      <p>A correção entra depois que o boato já andou. Ela também passa de vizinho em vizinho, mas só alcança quem ainda está em silêncio.</p>
      <p class="sinc-tente">Use o pincel Correção antes e depois de seguir. Faz diferença chegar cedo?</p>

      <h3 style="--c:#c9a6ff">Cortesia</h3>
      <p>Aqui um vizinho só não basta. Com o Algoritmo, cada pessoa passa a ver mais gente, e a mesma quantidade de vizinhos aderindo pesa menos.</p>
      <p class="sinc-tente">Suba θ e veja em que ponto a cortesia para de se espalhar. Depois pinte um grupo maior e tente de novo.</p>`],

    ['#ff8a70', 'A pergunta ética', `
      <p>No modelo, repassar é uma regra. Na vida, é uma escolha.</p>
      <p>Um estudo com cerca de 126 mil histórias que circularam no Twitter mostrou que as notícias falsas foram mais longe e mais rápido do que as verdadeiras, e que isso se deveu mais às pessoas do que aos robôs (Vosoughi, Roy e Aral, 2018).</p>
      <p>A filósofa Regina Rini analisa o que há de particular em “testemunhar” pelas redes sociais, isto é, em passar adiante algo como se fosse informação (2017).</p>
      <p class="sinc-tente">Para pensar: quem responde pelo estrago de um boato? Quem criou, quem repassou, quem desenhou o feed? E o que muda quando você é o terceiro vizinho a repassar?</p>`],

    ['#b3a394', 'O que o modelo não é', `
      <p>É um modelo de propagação, não um veredito. Ele não sabe o que é verdade nem mede intenção.</p>
      <p>Na grade todas as pessoas são iguais e seguem a mesma regra, sempre. Gente de verdade duvida, confere, muda de ideia e tem motivos.</p>
      <p>O resultado “o algoritmo dilui a cortesia” vale para a regra usada aqui: aderir quando uma parte fixa da vizinhança já aderiu. Com outra regra, o resultado pode ser outro.</p>
      <p>Não serve para prever o que vai acontecer numa rede real nem para julgar pessoas.</p>`],

    ['#a98c6e', 'Referências', `
      <ol class="sinc-refs">
        <li>Centola D, Macy M. Complex contagions and the weakness of long ties. <em>Am J Sociol</em>. 2007;113(3):702-734.</li>
        <li>Daley DJ, Kendall DG. Epidemics and rumours. <em>Nature</em>. 1964;204:1118.</li>
        <li>Gardner M. Mathematical Games: The fantastic combinations of John Conway’s new solitaire game “life”. <em>Sci Am</em>. 1970;223(4):120-123.</li>
        <li>Granovetter M. Threshold models of collective behavior. <em>Am J Sociol</em>. 1978;83(6):1420-1443.</li>
        <li>Maki DP, Thompson M. <em>Mathematical Models and Applications: With Emphasis on the Social, Life, and Management Sciences</em>. Englewood Cliffs: Prentice-Hall; 1973.</li>
        <li>Rini R. Fake news and partisan epistemology. <em>Kennedy Inst Ethics J</em>. 2017;27(2 Suppl):E-43-E-64.</li>
        <li>Schelling TC. Dynamic models of segregation. <em>J Math Sociol</em>. 1971;1(2):143-186.</li>
        <li>von Neumann J. <em>Theory of Self-Reproducing Automata</em>. Edited and completed by Burks AW. Urbana: University of Illinois Press; 1966.</li>
        <li>Vosoughi S, Roy D, Aral S. The spread of true and false news online. <em>Science</em>. 2018;359(6380):1146-1151.</li>
      </ol>`],

    ['#f3ecdf', 'Autoria', `
      <p><strong>© Prof. Mário César Nascimento, PhD · Ética Interativa</strong></p>
      <p>Simulador didático para as aulas de Ética. As situações são ilustrativas e não substituem orientação profissional.</p>`]
  ];

  const livro = '<img src="/Repasse-etico/leitura/livro.webp" alt="" width="26" height="26">';

  const abrir = document.createElement('button');
  abrir.type = 'button'; abrir.id = 'sinc-abrir'; abrir.className = 'sinc-btn';
  abrir.setAttribute('aria-haspopup', 'dialog');
  abrir.innerHTML = livro + '<span>Leitura</span>';

  const painel = document.createElement('div');
  painel.id = 'sinc-leitura'; painel.hidden = true;
  painel.innerHTML = `
    <div class="sinc-painel" role="dialog" aria-modal="true" aria-labelledby="sinc-titulo">
      <div class="sinc-topo">
        <h2 id="sinc-titulo" tabindex="-1">Leitura<small>Contexto, origem e referências do Repasse ético</small></h2>
        <button type="button" class="sinc-btn" data-fechar>Fechar</button>
      </div>
      <div class="sinc-corpo">${secoes.map(([cor, titulo, texto], i) => `
        <details${i === 0 ? ' open' : ''}>
          <summary><span class="sinc-bola" style="--c:${cor}"></span>${titulo}</summary>
          <div class="sinc-texto">${texto}</div>
        </details>`).join('')}
      </div>
      <div class="sinc-pe"><button type="button" class="sinc-btn" data-fechar>Entendi</button></div>
    </div>`;

  const rodape = document.createElement('footer');
  rodape.id = 'sinc-rodape';
  rodape.innerHTML = '<p>© Prof. Mário César Nascimento, PhD · Ética Interativa</p>';

  document.body.append(abrir, rodape, painel);

  const raiz = document.getElementById('root');
  const mostra = () => {
    painel.hidden = false;
    if (raiz) raiz.inert = true;
    rodape.inert = true; abrir.inert = true;
    painel.querySelector('.sinc-corpo').scrollTop = 0;
    painel.querySelector('#sinc-titulo').focus({ preventScroll: true });
  };
  const esconde = () => {
    painel.hidden = true;
    if (raiz) raiz.inert = false;
    rodape.inert = false; abrir.inert = false;
    abrir.focus({ preventScroll: true });
  };
  abrir.addEventListener('click', mostra);
  painel.addEventListener('click', e => { if (e.target === painel || e.target.closest('[data-fechar]')) esconde(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !painel.hidden) esconde(); });

  // uma seção aberta por vez: a leitura cabe melhor na tela do celular
  painel.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => {
    if (!d.open) return;
    painel.querySelectorAll('details[open]').forEach(o => { if (o !== d) o.open = false; });
  }));

  const mede = () => document.documentElement.style.setProperty('--sinc-rodape', rodape.offsetHeight + 'px');
  mede();
  addEventListener('resize', mede);
  if ('ResizeObserver' in window) new ResizeObserver(mede).observe(rodape);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mede);
})();
