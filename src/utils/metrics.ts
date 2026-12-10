import {
  ConfiguracaoCalendario,
  Pedido,
  StatusPedido,
} from '../types/personaliza';

export const CALENDARIO_PADRAO: ConfiguracaoCalendario = {
  horaInicio: 8,
  horaFim: 18,
  diasUteis: [1, 2, 3, 4, 5], // Segunda a Sexta
  feriados: [],
};

export function calcularHorasCorridas(inicioIso: string, fimIso?: string): number {
  const inicio = new Date(inicioIso).getTime();
  const fim = fimIso ? new Date(fimIso).getTime() : Date.now();
  if (Number.isNaN(inicio) || Number.isNaN(fim) || fim <= inicio) return 0;
  return (fim - inicio) / (1000 * 60 * 60);
}

export function calcularHorasUteis(
  inicioIso: string,
  fimIso: string | undefined,
  cal: ConfiguracaoCalendario = CALENDARIO_PADRAO
): number {
  const inicio = new Date(inicioIso);
  const fim = fimIso ? new Date(fimIso) : new Date();
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime()) || fim <= inicio) {
    return 0;
  }

  let minutosUteis = 0;
  const cursor = new Date(inicio.getTime());
  const limiteMaxDias = 365;
  let diasPercorridos = 0;

  while (cursor < fim && diasPercorridos < limiteMaxDias) {
    const diaSemana = cursor.getDay();
    const dataStr = cursor.toISOString().slice(0, 10);
    const ehDiaUtil = cal.diasUteis.includes(diaSemana) && !cal.feriados.includes(dataStr);

    if (ehDiaUtil) {
      const inicioExpediente = new Date(cursor);
      inicioExpediente.setHours(cal.horaInicio, 0, 0, 0);

      const fimExpediente = new Date(cursor);
      fimExpediente.setHours(cal.horaFim, 0, 0, 0);

      const janelaInicio = cursor > inicioExpediente ? cursor : inicioExpediente;
      const janelaFim = fim < fimExpediente ? fim : fimExpediente;

      if (janelaFim > janelaInicio) {
        minutosUteis += (janelaFim.getTime() - janelaInicio.getTime()) / (1000 * 60);
      }
    }

    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(0, 0, 0, 0);
    diasPercorridos += 1;
  }

  return minutosUteis / 60;
}

export function formatarDuracao(horas: number): string {
  if (!Number.isFinite(horas) || horas <= 0) return '0min';
  if (horas < 1) {
    return `${Math.round(horas * 60)}min`;
  }
  const h = Math.floor(horas);
  const m = Math.round((horas - h) * 60);
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const restoH = h % 24;
    return restoH > 0 ? `${d}d ${restoH}h` : `${d}d`;
  }
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor || 0);
}

export function formatarDataHora(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatarDataCurta(data?: string): string {
  if (!data) return 'Não informado';
  if (data.length === 10 && data.includes('-')) {
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  }
  const d = new Date(data);
  if (Number.isNaN(d.getTime())) return data;
  return d.toLocaleDateString('pt-BR');
}

export function pedidoEstaAtrasado(pedido: Pedido): boolean {
  if (!pedido.prazoValidado) return false;
  if (
    pedido.status === 'Entregue' ||
    pedido.status === 'Cancelado' ||
    pedido.status === 'Rascunho'
  ) {
    return false;
  }
  const hoje = new Date().toISOString().slice(0, 10);
  return hoje > pedido.prazoValidado;
}

export function pedidoProximoDoPrazo(pedido: Pedido, diasAlerta = 2): boolean {
  if (!pedido.prazoValidado || pedidoEstaAtrasado(pedido)) return false;
  if (
    pedido.status === 'Entregue' ||
    pedido.status === 'Cancelado' ||
    pedido.status === 'Rascunho'
  ) {
    return false;
  }
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const prazo = new Date(`${pedido.prazoValidado}T00:00:00`);
  const diffDias = (prazo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24);
  return diffDias >= 0 && diffDias <= diasAlerta;
}

export interface ResultadoOtifPedido {
  elegivel: boolean;
  onTime: boolean;
  inFull: boolean;
  otif: boolean;
  motivoFalha: string;
}

export function avaliarOtifPedido(pedido: Pedido): ResultadoOtifPedido {
  if (
    pedido.status !== 'Entregue' ||
    !pedido.prazoValidado ||
    !pedido.dataEntregaEfetiva
  ) {
    return {
      elegivel: false,
      onTime: false,
      inFull: false,
      otif: false,
      motivoFalha: 'Pedido não elegível (ainda não entregue ou sem prazo validado)',
    };
  }

  const dataEntregaDia = pedido.dataEntregaEfetiva.slice(0, 10);
  const onTime = dataEntregaDia <= pedido.prazoValidado;
  const inFull =
    pedido.quantidadeTotalSolicitada > 0 &&
    pedido.quantidadeTotalEntregue >= pedido.quantidadeTotalSolicitada;
  const otif = onTime && inFull;

  let motivoFalha = 'Atendeu On Time e In Full';
  if (!onTime && !inFull) {
    motivoFalha = 'Entregue fora do prazo validado e com quantidade incompleta';
  } else if (!onTime) {
    motivoFalha = `Entregue após o prazo validado (${formatarDataCurta(pedido.prazoValidado)})`;
  } else if (!inFull) {
    motivoFalha = `Quantidade incompleta (${pedido.quantidadeTotalEntregue}/${pedido.quantidadeTotalSolicitada})`;
  }

  return { elegivel: true, onTime, inFull, otif, motivoFalha };
}

export interface ResumoOtif {
  totalElegiveis: number;
  totalOnTime: number;
  totalInFull: number;
  totalOtif: number;
  totalAtrasados: number;
  totalIncompletos: number;
  percentualOtif: number | null;
  percentualOnTime: number | null;
  percentualInFull: number | null;
}

export function calcularResumoOtif(pedidos: Pedido[]): ResumoOtif {
  const validos = pedidos.filter(
    (p) => p.status === 'Entregue' && Boolean(p.prazoValidado) && Boolean(p.dataEntregaEfetiva)
  );

  let totalOnTime = 0;
  let totalInFull = 0;
  let totalOtif = 0;
  let totalAtrasados = 0;
  let totalIncompletos = 0;

  validos.forEach((p) => {
    const res = avaliarOtifPedido(p);
    if (res.onTime) totalOnTime += 1;
    else totalAtrasados += 1;

    if (res.inFull) totalInFull += 1;
    else totalIncompletos += 1;

    if (res.otif) totalOtif += 1;
  });

  const totalElegiveis = validos.length;
  return {
    totalElegiveis,
    totalOnTime,
    totalInFull,
    totalOtif,
    totalAtrasados,
    totalIncompletos,
    percentualOtif: totalElegiveis > 0 ? (totalOtif / totalElegiveis) * 100 : null,
    percentualOnTime: totalElegiveis > 0 ? (totalOnTime / totalElegiveis) * 100 : null,
    percentualInFull: totalElegiveis > 0 ? (totalInFull / totalElegiveis) * 100 : null,
  };
}

export interface LeadTimePorEtapa {
  etapa: StatusPedido;
  amostras: number;
  mediaHoras: number;
  maiorHoras: number;
  menorHoras: number;
}

export function calcularLeadTimePorEtapa(
  pedidos: Pedido[],
  usarHorasUteis: boolean,
  cal: ConfiguracaoCalendario = CALENDARIO_PADRAO
): LeadTimePorEtapa[] {
  const mapa = new Map<StatusPedido, number[]>();

  pedidos
    .filter((p) => p.status !== 'Rascunho' && p.status !== 'Cancelado')
    .forEach((pedido) => {
      pedido.etapas.forEach((reg) => {
        if (!reg.conclusaoEm) return;
        const horas = usarHorasUteis
          ? calcularHorasUteis(reg.inicioEm, reg.conclusaoEm, cal)
          : calcularHorasCorridas(reg.inicioEm, reg.conclusaoEm);
        const lista = mapa.get(reg.etapa) || [];
        lista.push(horas);
        mapa.set(reg.etapa, lista);
      });
    });

  const resultado: LeadTimePorEtapa[] = [];
  mapa.forEach((valores, etapa) => {
    if (valores.length === 0) return;
    const soma = valores.reduce((acc, v) => acc + v, 0);
    resultado.push({
      etapa,
      amostras: valores.length,
      mediaHoras: soma / valores.length,
      maiorHoras: Math.max(...valores),
      menorHoras: Math.min(...valores),
    });
  });

  return resultado.sort((a, b) => b.mediaHoras - a.mediaHoras);
}

export function calcularLeadTimeTotalPedido(
  pedido: Pedido,
  usarHorasUteis: boolean,
  cal: ConfiguracaoCalendario = CALENDARIO_PADRAO
): number {
  if (!pedido.etapas.length) return 0;
  const inicio = pedido.etapas[0].inicioEm;
  const fim =
    pedido.status === 'Entregue'
      ? pedido.dataEntregaEfetiva || pedido.atualizadoEm
      : undefined;
  return usarHorasUteis
    ? calcularHorasUteis(inicio, fim, cal)
    : calcularHorasCorridas(inicio, fim);
}