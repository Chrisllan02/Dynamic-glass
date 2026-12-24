# Dynamic Glass

Duas extensões do Chrome feitas no mesmo projeto:

| Extensão | O que faz | Código | Pasta gerada |
|---|---|---|---|
| **Dynamic Glass Ilha** | Ilha flutuante que acompanha a pessoa em qualquer site, com música, foco e agenda | `island/` | `dist/island` |
| **Dynamic Glass Nova Aba** | Nova aba com visual de vidro, relógio, busca, atalhos, agenda, clima e fundos animados | raiz, `components/`, `hooks/`, `services/` | `dist/newtab` |

São duas porque a Chrome Web Store não aceita, na mesma extensão, trocar a nova aba e fazer outra coisa. O detalhe e os textos da loja estão em [CHROMEWEBSTORE.md](CHROMEWEBSTORE.md).

## Rodar

```bash
npm install
npm test
npm run build
npm run zip
```

`npm run build` gera as duas pastas. `npm run zip` gera os dois arquivos para enviar à loja, em `release/`.

Para testar no Chrome: abra `chrome://extensions`, ative o modo do desenvolvedor, clique em "Carregar sem compactação" e escolha `dist/island` ou `dist/newtab`. As duas podem ficar instaladas juntas.

## Como a ilha funciona

```
aba com som ──► núcleo da extensão ──► armazenamento do navegador ──► todas as abas
   (lê a mídia)     (background.ts)        (timer, agenda, mídia)        (Island.tsx)
```

- O núcleo é o único que altera os dados. As abas mandam pedidos, e cada pedido é conferido em `island/lib/validate.ts`.
- O timer guarda a hora de término, não uma contagem. Por isso continua certo com a aba fechada.
- A ilha fica isolada da página: o visual do site não a altera e o que é digitado nela não chega ao site.
- Texto pessoal (título da mídia, item da agenda, relógio) usa sempre o componente `Private`, de `island/components/parts.tsx`. Texto comum dentro da ilha pode ser encontrado pelo site com `window.find()`.

## Regras para não ser recusada na loja

- Cada extensão faz uma coisa só. Função nova na nova aba não vai para a ilha, e vice-versa.
- Permissão nova só com um recurso visível que precise dela, e com a justificativa escrita em `CHROMEWEBSTORE.md`.
- Nada carregado de fora: código, fontes, imagens de fundo e animações vão dentro do pacote.
- Dado novo guardado ou enviado exige atualizar `PRIVACIDADE.md` e as páginas de privacidade dos pacotes.
- Versão nova: altere em `package.json`, `public/manifest.json` e `island/public/manifest.json`.

A chave do Gemini é informada pela própria pessoa nos ajustes da Nova Aba e fica só no navegador dela.
