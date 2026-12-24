# Feiticeiros & Maldições v2.0 — Ficha Automática

Aplicativo web estilo CRIS com ficha 100% automática para **Feiticeiros & Maldições** (Livro Básico v2.0 + Enciclopédia Amaldiçoada).

## Acessar Online
- **GitHub Pages:** https://caiotoscano1.github.io/feiticeiros-e-maldicoes/

## Principais Recursos
- **Automação completa:** atributos, PV/PE/Vigor por classe, Multiclasse, perícias, CA, RD, movimento, iniciativa, ataques, danos e dados de dano conectados com talentos, habilidades, técnicas, propriedades e kits.
- **Escalamento inteligente:** diferencia automaticamente o que escala por **nível de personagem** vs. **nível de especialização**.
- **Catálogo completo:** 29 técnicas (incl. `Seis Olhos`, `Cópia`, `Ilimitado`, `Trem do Puro Amor` e `Arsenal Marcial`), 285 habilidades de técnica, 303 habilidades de especialização, 60 talentos, 71 aptidões, 56 armas (incl. Grau Especial), 57 itens, 19 invocações e 8 kits.
- **Equipamentos completos:** graus e 12 propriedades de uniforme (incl. `Propulsor`, `Marcial` e `Furtivo`), 5 propriedades de escudo e 27 propriedades de arma.
- **Expansões de Domínio interativas:** ativar/encerrar, gasto automático de PE, banners de Domínio Ativo e Exaustão, amplificação (`+Dano`, `+CD`, `Ignora RD`), efeitos ambientais, barreira, confronto e Modificação Completa.
- **Kits de Ferramentas:** Maestria automática no Ofício, rolagem de CDs de criação (`C1–C4`) e buffs de descanso de **Armeiro** e **Cozinheiro**.
- **Pop-up de detalhes (`ⓘ`):** clique em qualquer habilidade, arma, item, kit, voto, domínio ou invocação para abrir a descrição e composição de cálculo.
- **Votos de Restrição livres**, **Invocações completas**, **override manual de dano** e **armazenamento local (`localStorage`)**.

## Compartilhar Fichas
Cada usuário tem suas próprias fichas salvas localmente no navegador (`localStorage`). Para enviar uma ficha para amigos ou para o mestre, use **Compartilhar / JSON** (copiar código ou exportar `.json`) e **Importar Ficha**.

## Rebuild Local
O arquivo `index.html` é autocontido (100% offline, ~924 kB). Para recompilar após editar `engine.js`, `app.js`, `styles.css` ou `catalog_raw.json`:

```bash
python3 bundle.py
```
