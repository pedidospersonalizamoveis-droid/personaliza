import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Package,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { Pedido, StatusPedido } from '../types/personaliza';
import {
  avaliarOtifPedido,
  formatarDataCurta,
  formatarMoeda,
  pedidoEstaAtrasado,
} from '../utils/metrics';
import { corBadgeStatus } from './PedidosList';

interface DashboardProps {
  pedidos: Pedido[];
  onSelecionarPedido?: (pedido: Pedido) => void;
}

const ETAPAS_FUNIL: { titulo: string; statuses: StatusPedido[]; cor: string }[] = [
  {
    titulo: 'Registrado / Pendente',
    statuses: ['Registrado', 'Pendente'],
    cor: 'bg-[#A1887F]',
  },
  {
    titulo: 'Análise e Aprovação Técnica',
    statuses: ['Em análise técnica', 'Aprovado', 'Liberado'],
    cor: 'bg-amber-600',
  },
  {
    titulo: 'Em Produção',
    statuses: ['Em produção'],
    cor: 'bg-[#6D4C41]',
  },
  {
    titulo: 'Concluído / Expedição',
    statuses: ['Concluído', 'Em expedição'],
    cor: 'bg-sky-700',
  },
  {
    titulo: 'Entregue',
    statuses: ['Entregue'],
    cor: 'bg-emerald-700',
  },
];

export function Dashboard({ pedidos, onSelecionarPedido }: DashboardProps) {
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [incluirTeste, setIncluirTeste] = useState(true);

  const pedidosBase = useMemo(() => {
    return pedidos.filter((p) => {
      if (!incluirTeste && p.modoTeste) return false;
      if (p.status === 'Rascunho') return false;
      if (de && p.dataVenda < de) return false;
      if (ate && p.dataVenda > ate) return false;
      return true;
    });
  }, [pedidos, de, ate, incluirTeste]);

  const ativos = useMemo(
    () => pedidosBase.filter((p) => p.status !== 'Cancelado'),
    [pedidosBase]
  );

  const emAndamento = useMemo(
    () => ativos.filter((p) => p.status !== 'Entregue'),
    [ativos]
  );

  const atrasados = useMemo(
    () => emAndamento.filter((p) => pedidoEstaAtrasado(p)),
    [emAndamento]
  );

  const entregues = useMemo(
    () => ativos.filter((p) => p.status === 'Entregue'),
    [ativos]
  );

  const faturamentoTotal = useMemo(
    () => ativos.reduce((acc, p) => acc + p.valorTotalVendido, 0),
    [ativos]
  );

  const totalUnidades = useMemo(
    () =>
      ativos.reduce(
        (acc, p) =>
          acc +
          (p.itens?.reduce((soma, it) => soma + (Number(it.quantidade) || 0), 0) || 0),
        0
      ),
    [ativos]
  );

  const taxaOtif = useMemo(() => {
    if (entregues.length === 0) return null;
    const positivos = entregues.filter((p) => avaliarOtifPedido(p).otif).length;
    return Math.round((positivos / entregues.length) * 100);
  }, [entregues]);

  // Gráfico 1: Evolução de vendas por data
  const vendasPorData = useMemo(() => {
    const mapa = new Map<string, { data: string; total: number; qtd: number }>();
    ativos.forEach((p) => {
      const chave = p.dataVenda || 'Sem data';
      const atual = mapa.get(chave) || { data: chave, total: 0, qtd: 0 };
      mapa.set(chave, {
        data: chave,
        total: atual.total + p.valorTotalVendido,
        qtd: atual.qtd + 1,
      });
    });
    return Array.from(mapa.values())
      .sort((a, b) => a.data.localeCompare(b.data))
      .slice(-12);
  }, [ativos]);

  const maxVendaDia = useMemo(
    () => Math.max(1, ...vendasPorData.map((d) => d.total)),
    [vendasPorData]
  );

  // Gráfico 2: Produtos mais vendidos
  const rankingProdutos = useMemo(() => {
    const mapa = new Map<string, { nome: string; unidades: number; valor: number }>();
    ativos.forEach((p) => {
      (p.itens || []).forEach((it) => {
        const nome = it.produto || 'Não especificado';
        const subtotal = Math.max(0, it.quantidade * it.valorUnitario - it.desconto);
        const atual = mapa.get(nome) || { nome, unidades: 0, valor: 0 };
        mapa.set(nome, {
          nome,
          unidades: atual.unidades + (Number(it.quantidade) || 0),
          valor: atual.valor + subtotal,
        });
      });
    });
    return Array.from(mapa.values())
      .sort((a, b) => b.unidades - a.unidades || b.valor - a.valor)
      .slice(0, 6);
  }, [ativos]);

  const maxUnidadesProduto = useMemo(
    () => Math.max(1, ...rankingProdutos.map((r) => r.unidades)),
    [rankingProdutos]
  );

  // Gráfico 3: Distribuição por etapa da fábrica
  const etapasResumo = useMemo(() => {
    return ETAPAS_FUNIL.map((grupo) => {
      const count = ativos.filter((p) => grupo.statuses.includes(p.status)).length;
      const pct = ativos.length > 0 ? Math.round((count / ativos.length) * 100) : 0;
      return { ...grupo, count, pct };
    });
  }, [ativos]);

  // Gráfico 4: Participação por Vendedor
  const porVendedor = useMemo(() => {
    const mapa = new Map<string, { nome: string; total: number; pedidos: number }>();
    ativos.forEach((p) => {
      const nome = p.vendedor || 'Não informado';
      const atual = mapa.get(nome) || { nome, total: 0, pedidos: 0 };
      mapa.set(nome, {
        nome,
        total: atual.total + p.valorTotalVendido,
        pedidos: atual.pedidos + 1,
      });
    });
    return Array.from(mapa.values()).sort((a, b) => b.total - a.total);
  }, [ativos]);

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723] flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#6D4C41]" />
            Dashboard Geral
          </h1>
          <p className="text-sm text-[#795548]">
            Visão consolidada de vendas, produção, prazos e produtos mais procurados.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#5D4037] bg-white border border-[#E5DDD5] px-3.5 py-2 rounded-xl cursor-pointer">
          <input
            type="checkbox"
            checked={incluirTeste}
            onChange={(e) => setIncluirTeste(e.target.checked)}
            className="rounded accent-purple-700"
          />
          Incluir pedidos TESTE
        </label>
      </div>

      {/* Filtro de período */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-medium text-[#5D4037] mb-1">De</label>
          <input
            type="date"
            value={de}
            onChange={(e) => setDe(e.target.value)}
            className="rounded-lg border border-[#D7CCC8] px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5D4037] mb-1">Até</label>
          <input
            type="date"
            value={ate}
            onChange={(e) => setAte(e.target.value)}
            className="rounded-lg border border-[#D7CCC8] px-3 py-1.5 text-sm"
          />
        </div>
        {(de || ate) && (
          <button
            type="button"
            onClick={() => {
              setDe('');
              setAte('');
            }}
            className="text-xs font-medium text-[#6D4C41] hover:underline pb-2"
          >
            Limpar datas
          </button>
        )}
      </div>

      {/* Cards Principais (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#8D6E63]">
            <span>Volume Vendido</span>
            <TrendingUp className="w-4 h-4 text-[#6D4C41]" />
          </div>
          <div className="text-2xl font-bold text-[#3E2723]">
            {formatarMoeda(faturamentoTotal)}
          </div>
          <div className="text-xs text-[#795548]">
            {ativos.length} pedido(s) ativo(s) no período
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#8D6E63]">
            <span>Peças / Unidades</span>
            <Package className="w-4 h-4 text-[#6D4C41]" />
          </div>
          <div className="text-2xl font-bold text-[#3E2723]">{totalUnidades} un.</div>
          <div className="text-xs text-[#795548]">
            Ticket médio:{' '}
            {formatarMoeda(ativos.length > 0 ? faturamentoTotal / ativos.length : 0)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#8D6E63]">
            <span>Em Andamento / Atrasos</span>
            <Clock className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-bold text-[#3E2723]">{emAndamento.length}</div>
          <div className="text-xs">
            {atrasados.length > 0 ? (
              <span className="font-semibold text-red-700">
                {atrasados.length} pedido(s) em atraso
              </span>
            ) : (
              <span className="text-emerald-700 font-medium">Nenhum pedido atrasado</span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#8D6E63]">
            <span>Índice OTIF (No Prazo)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold text-[#3E2723]">
            {taxaOtif !== null ? `${taxaOtif}%` : '—'}
          </div>
          <div className="text-xs text-[#795548]">
            {entregues.length} pedido(s) entregue(s)
          </div>
        </div>
      </div>

      {/* Linha 1 de Gráficos: Evolução de Vendas + Funil da Fábrica */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Gráfico de Barras Verticais */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#3E2723]">
              Evolução de Vendas por Data
            </h2>
            <span className="text-xs text-[#8D6E63]">Últimas datas com venda</span>
          </div>

          {vendasPorData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[#8D6E63]">
              Sem vendas registradas para exibir o gráfico neste período.
            </div>
          ) : (
            <div className="h-52 flex items-end gap-2 pt-6 pb-2 px-2 border-b border-[#EFE9E1]">
              {vendasPorData.map((dia) => {
                const alturaPct = Math.max(8, Math.round((dia.total / maxVendaDia) * 100));
                return (
                  <div
                    key={dia.data}
                    className="flex-1 flex flex-col items-center gap-1.5 group min-w-[36px]"
                  >
                    <span className="text-[10px] font-semibold text-[#4E342E] opacity-85 group-hover:opacity-100 text-center">
                      {formatarMoeda(dia.total).replace(',00', '')}
                    </span>
                    <div className="w-full max-w-[42px] h-32 flex items-end justify-center">
                      <div
                        style={{ height: `${alturaPct}%` }}
                        title={`${formatarDataCurta(dia.data)}: ${formatarMoeda(dia.total)} (${dia.qtd} ped.)`}
                        className="w-full rounded-t-lg bg-[#6D4C41] group-hover:bg-[#3E2723] transition-all"
                      />
                    </div>
                    <span className="text-[10px] text-[#795548] whitespace-nowrap">
                      {dia.data.length === 10
                        ? `${dia.data.slice(8, 10)}/${dia.data.slice(5, 7)}`
                        : dia.data}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Funil de Etapas da Fábrica */}
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#3E2723]">Status da Produção</h2>

          <div className="space-y-3.5">
            {etapasResumo.map((et) => (
              <div key={et.titulo} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#3E2723]">{et.titulo}</span>
                  <span className="text-[#795548] font-semibold">
                    {et.count} ({et.pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#EFE9E1] overflow-hidden">
                  <div
                    style={{ width: `${et.pct}%` }}
                    className={`h-full rounded-full ${et.cor} transition-all`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Linha 2 de Gráficos: Produtos Mais Vendidos + Participação por Vendedor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#3E2723]">
            Produtos Mais Vendidos (Unidades)
          </h2>

          {rankingProdutos.length === 0 ? (
            <p className="text-xs text-[#8D6E63]">Nenhum item registrado neste período.</p>
          ) : (
            <div className="space-y-3">
              {rankingProdutos.map((prod) => {
                const largura = Math.max(8, Math.round((prod.unidades / maxUnidadesProduto) * 100));
                return (
                  <div key={prod.nome} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#3E2723]">{prod.nome}</span>
                      <span className="text-[#5D4037]">
                        <strong>{prod.unidades} un.</strong> • {formatarMoeda(prod.valor)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#EFE9E1] overflow-hidden">
                      <div
                        style={{ width: `${largura}%` }}
                        className="h-full rounded-full bg-[#4E342E]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#3E2723]">
            Participação por Vendedor
          </h2>

          {porVendedor.length === 0 ? (
            <p className="text-xs text-[#8D6E63]">Sem vendas registradas neste período.</p>
          ) : (
            <div className="space-y-3">
              {porVendedor.map((vend) => {
                const pct =
                  faturamentoTotal > 0
                    ? Math.round((vend.total / faturamentoTotal) * 100)
                    : 0;
                return (
                  <div key={vend.nome} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#3E2723]">
                        {vend.nome}{' '}
                        <span className="font-normal text-[#8D6E63]">
                          ({vend.pedidos} ped.)
                        </span>
                      </span>
                      <span className="text-[#5D4037] font-semibold">
                        {formatarMoeda(vend.total)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#EFE9E1] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(6, pct)}%` }}
                        className="h-full rounded-full bg-[#8D6E63]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Alerta rápido de pedidos atrasados */}
      {atrasados.length > 0 && (
        <div className="bg-white rounded-xl border border-red-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-red-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Pedidos em Atraso que Exigem Atenção ({atrasados.length})
          </h2>
          <div className="divide-y divide-[#EFE9E1] text-xs">
            {atrasados.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelecionarPedido && onSelecionarPedido(p)}
                className={`py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                  onSelecionarPedido ? 'cursor-pointer hover:bg-[#FAF7F4] px-2 rounded-lg' : ''
                }`}
              >
                <div>
                  <span className="font-bold text-[#3E2723]">{p.numero}</span> —{' '}
                  <span>{p.cliente}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[#795548]">
                    Prazo validado: <strong>{formatarDataCurta(p.prazoValidado)}</strong>
                  </span>
                  <span
                    className={`font-medium px-2 py-0.5 rounded-full border ${corBadgeStatus(
                      p.status
                    )}`}
                  >
                    {p.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}