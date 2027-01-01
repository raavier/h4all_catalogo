// O mapa: espaços, rotas e o que cada um é. Não sabe nada de partida.
export const ZONAS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Ceres', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const SOL = { x: 1458 / 2000, y: 982 / 1342 }, PROP = 2000 / 1342;

export class Mapa {
  constructor(m) {
    this.nos = m.nos; this.rotas = m.rotas; this.zonas = m.zonas; this.viz = m.nos.map(() => []); this.buggy = m.buggy;
    m.rotas.forEach((r, i) => {
      // `rot` é o lado da interseção por onde a rota entra no espaço: o mesmo nos dois lados quer dizer que a linha segue reta.
      const pontilhada = r.seta !== undefined;
      this.viz[r.a].push({ rota: i, para: r.b, rot: r.ra, pontilhada, contra: pontilhada && r.seta !== r.b }); this.viz[r.b].push({ rota: i, para: r.a, rot: r.rb, pontilhada, contra: pontilhada && r.seta !== r.a });
    });
    this.porNome = new Map(m.nos.filter(n => n.site).map(n => [n.site.nome, n.id]));
    this.leo = m.nos.find(n => n.rotulo === 'LEO').id; this.nomes = new Map();
  }
  saida(no, rota) { return this.viz[no].find(v => v.rota === rota); }
  /** Virar: sair de uma interseção sem ícone por uma linha que não é a continuação da que se usou para entrar. */
  vira(no, entrou, sai) { return entrou != null && this.nos[no].t === 'hohmann' && this.saida(no, entrou).rot !== this.saida(no, sai).rot; }
  /** A hora do relógio em volta do Sol e a zona, como os manuais dizem onde um lugar fica. */
  onde(no) {
    const n = this.nos[no], a = Math.atan2((n.y - SOL.y), (n.x - SOL.x) * PROP), min = Math.round((((a * 180 / Math.PI) + 90 + 360) % 360) / 360 * 48) * 15 % 720;
    return `${Math.floor(min / 60) || 12}:${String(min % 60).padStart(2, '0')}, zona ${ZONAS[n.z]}`;
  }
  /** Um nome para qualquer espaço: o impresso ou, sem ele, o tipo e o site mais próximo. */
  nome(no) {
    if (!this.nomes.has(no)) {
      const n = this.nos[no]; let t = n.site?.nome ?? n.nome;
      if (!t) {
        const d = o => Math.hypot((o.x - n.x) * PROP, o.y - n.y), p = this.nos.filter(o => (o.site || o.nome) && o.id !== n.id).sort((a, b) => d(a) - d(b))[0], tipo = this.tipo(no);
        t = d(p) < .05 ? `${tipo} perto de ${p.site?.nome ?? p.nome.replace(/ \(.*/, '')}` : `${tipo} às ${this.onde(no).split(',')[0]} (${ZONAS[n.z]})`;
      }
      this.nomes.set(no, t);
    }
    return this.nomes.get(no);
  }
  tipo(no) {
    const n = this.nos[no]; if (n.site) return 'Site'; if (n.rotulo === 'saida') return 'Saída'; if (n.flyby) return 'Flyby'; if (n.pouso) return n.pouso === 1 ? 'Lander Burn' : 'Half Lander Burn'; if (n.t === 'burn') return 'Burn Space';
    if (n.perigo) return n.perigo === 'aerobrake' ? 'Aerobrake' : 'Crash Hazard'; return { hohmann: 'Hohmann', lagrange: 'Lagrange', radhaz: 'Radiation Belt' }[n.t];
  }
}
