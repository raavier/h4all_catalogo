#!/bin/sh
# Publica no Firebase Hosting (https://foguete-4-all.web.app) o último commit, e só os arquivos do app.
# O site fica no projeto cavaleiro-mago, ao lado dos outros; "site", no firebase.json, garante que só este muda.
# Antes: npx firebase-tools@14 login. Some 1 no ?v= do index.html quando mudar algum .js ou .css.
set -e
cd "$(dirname "$0")"
grep -q '"site": "foguete-4-all"' firebase.json || { echo 'firebase.json sem o site'; exit 1; }
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
git archive HEAD firebase.json index.html nucleo.js conta.js jogo.js partidas.js novidades.js estilo.css icone.svg icones manifest.webmanifest fontes motor tela | tar -x -C "$d"
cd "$d"
# Os .js ficam guardados no aparelho por um ano: cada import leva o mesmo ?v= da página.
v=$(sed -n 's/.*src="jogo\.js?v=\([0-9]*\).*/\1/p' index.html); [ -n "$v" ] || { echo 'index.html sem versão'; exit 1; }
sed -i "s/\(from '\.[^']*\.js\)'/\1?v=$v'/g" *.js motor/*.js tela/*.js
if grep -hE "from '\.[^']*\.js'" *.js motor/*.js tela/*.js; then echo 'import sem versão'; exit 1; fi
npx -y firebase-tools@14 deploy --only hosting:foguete-4-all --project cavaleiro-mago --non-interactive
