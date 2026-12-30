# Repasse ético

Simulação para aula de ética: boato ou cortesia no feed.

A página fica em [drmarionascimento.github.io/Repasse-etico](https://drmarionascimento.github.io/Repasse-etico/).

O Sincício, de fisiologia, permanece no repositório próprio.

## Como está organizado

- `src/engine.ts`: as regras da grade. São as mesmas da primeira versão publicada, conferidas passo a passo contra ela.
- `src/app.tsx` e `src/styles.css`: a tela.
- `leitura/`: o botão **Leitura** (contexto, origem, o que observar, a pergunta ética, limites do modelo, referências e autoria), o ícone do livro e o rodapé com a assinatura. Fica fora do pacote gerado.
- `pages.html`: a página de entrada usada na compilação. Ela chama a fonte Inter e os dois arquivos da pasta `leitura/`.

## Padrão visual

- Uma cor por variável, a mesma no card, na conta, na legenda e no gráfico.
- Cards de métricas com borda e brilho na cor da variável e altura fixa.
- Conta com valores ao vivo.
- No zoom 1 a grade inteira cabe na área. O gráfico fica dentro da própria caixa e tem legenda.
- Relevo na grade: silêncio afundado, repasse e correção elevados, já viu rente. O relevo é só desenho.
- Botões com volume e reação ao toque.
- Bloco "Como interpretar".

## Para publicar

`npm install`, `npm run build`, copiar `dist/pages.html` para `index.html` e `dist/assets/` para `assets/`.
