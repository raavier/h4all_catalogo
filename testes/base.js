import { readFileSync } from 'node:fs';
export const DADOS = JSON.parse(readFileSync(new URL('../../h4all_catalogo_dados/catalogo.json', import.meta.url)));
