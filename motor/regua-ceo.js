/** O que o conselho pede na reunião: n discos já virados, f fatalidades (Apêndice V6). */
export const kpi = (n, f = 0) => n * (7 + n) + 3 * f;
