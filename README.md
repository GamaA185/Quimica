# Alambique

Laboratórios interativos de química e engenharia química que rodam no navegador, sem instalar nada.

**Abrir o site:** https://gamaa185.github.io/Quimica/

[![Orbital 4f do hidrogênio em 3D](apps/orbitais/capa.jpg)](https://gamaa185.github.io/Quimica/apps/orbitais/)

## Laboratórios

| Laboratório | O que dá para fazer | Feito com |
| :-- | :-- | :-- |
| [Orbitais do hidrogênio](https://gamaa185.github.io/Quimica/apps/orbitais/) ([código](apps/orbitais/)) | Girar, cortar e comparar 55 orbitais calculados pela solução exata de Schrödinger; roteiro guiado e jogo | WebGL 2, GLSL, JavaScript |

## Estrutura

```
index.html        página inicial
apps/<nome>/      um laboratório por pasta, com README e testes próprios
```

Não há etapa de build. Para ver no computador, rode `python -m http.server` nesta pasta e abra http://localhost:8000. Para testar o laboratório de orbitais, com Node 20 ou mais novo:

```bash
node --test apps/orbitais/testes/fisica.test.js
```

## Licença

[MIT](LICENSE)
