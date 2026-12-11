import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  AlertTriangle,
  Clock,
  Eye,
  Filter,
  Truck,
  PackageCheck,
} from 'lucide-react';
import { Pedido, StatusPedido } from '../types/personaliza';
import {
  formatarDataCurta,
  formatarMoeda,
  pedidoEstaAtrasado,
} from '../utils/metrics';

export type AbaPedidos = 'todos' | 'entregas' | 'pronta-entrega';

interface PedidosListProps {
  pedidos: Pedido[];
  podeCadastrar: boolean;
  abaInicial?: AbaPedidos;
  onNovoPedido: () => void;
  onSelecionarPedido: (pedido: Pedido) => void;
}

const TODAS_SITUACOES: StatusPedido[] = [
  'Rascunho',
  'Registrado',
  'Em análise técnica',
  'Pendente',
  'Aprovado',
  'Liberado',
  'Em produção',
  'Concluído',
  'Em expedição',
  'Entregue',
  'Cancelado',
];

export function corBadgeStatus(status: StatusPedido): string {
  switch (status) {
    case 'Entregue':
    case 'Concluído':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Em produção':
    case 'Em expedição':
    case 'Em análise técnica':
    case 'Aprovado':
    case 'Liberado':
      return 'bg-amber-50 text-amber-900 border-amber-200';
    case 'Pendente':
      return 'bg-orange-50 text-orange-800 border-orange-200';
    case 'Cancelado':
      return 'bg-red-50 text-red-800 border-red-200';
    case 'Rascunho':
      return 'bg-stone-100 text-stone-700 border-stone-200';
    default:
      return 'bg-[#EFE9E1] text-[#4E342E] border-[#D7CCC8]';
  }
}

function textoStatusPedido(p: Pedido): string {
  if (p.prontaEntrega && p.status === 'Em expedição') {
    return p.modalidadeProntaEntrega === 'retirada'
      ? 'Aguardando retirada'
      : 'Aguardando entrega';
  }
  return p.status;
}

export function PedidosList({
  pedidos,
  podeCadastrar,
  abaInicial = 'todos',
  onNovoPedido,
  onSelecionarPedido,
}: PedidosListProps) {
  const [abaLista, setAbaLista] = useState<AbaPedidos>(abaInicial);
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<string>('Todas');
  const [vendedorFiltro, setVendedorFiltro] = useState<string>('Todos');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [incluirTeste, setIncluirTeste] = useState(true);
  const [somenteAtrasados, setSomenteAtrasados] = useState(false);

  useEffect(() => {
    setAbaLista(abaInicial);
  }, [abaInicial]);

  const totalAguardandoEntrega = useMemo(
    () => pedidos.filter((p) => p.status === 'Em expedição').length,
    [pedidos]
  );

  const totalProntaEntrega = useMemo(
    () => pedidos.filter((p) => Boolean(p.prontaEntrega)).length,
    [pedidos]
  );

  const vendedoresDisponiveis = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => {
      if (p.vendedor) set.add(p.vendedor);
    });
    return Array.from(set).sort();
  }, [pedidos]);

  const pedidosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (abaLista === 'entregas' && p.status !== 'Em expedição') return false;
      if (abaLista === 'pronta-entrega' && !p.prontaEntrega) return false;
      if (!incluirTeste && p.modoTeste) return false;
      if (situacao !== 'Todas' && p.status !== situacao) return false;
      if (vendedorFiltro !== 'Todos' && p.vendedor !== vendedorFiltro) return false;
      if (dataInicio && p.dataVenda < dataInicio) return false;
      if (dataFim && p.dataVenda > dataFim) return false;
      if (somenteAtrasados && !pedidoEstaAtrasado(p)) return false;

      if (!termo) return true;
      const bateBasico =
        p.numero.toLowerCase().includes(termo) ||
        p.cliente.toLowerCase().includes(termo) ||
        p.vendedor.toLowerCase().includes(termo);
      const bateItens = p.itens.some(
        (it) =>
          it.produto.toLowerCase().includes(termo) ||
          it.material.toLowerCase().includes(termo)
      );
      return bateBasico || bateItens;
    });
  }, [
    pedidos,
    abaLista,
    busca,
    situacao,
    vendedorFiltro,
    dataInicio,
    dataFim,
    incluirTeste,
    somenteAtrasados,
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723]">Pedidos</h1>
          <p className="text-sm text-[#795548]">
            Acompanhe o andamento, prazos validados, entregas e histórico de cada pedido.
          </p>
        </div>
        {podeCadastrar && (
          <button
            type="button"
            onClick={onNovoPedido}
            className="inline-flex items-center justify-center gap-2 bg-[#4E342E] hover:bg-[#3E2723] text-white text-sm font-medium px-4 py-2.5 rounded-xl transition"
          >
            <Plus className="w-4 h-4" />
            Novo pedido
          </button>
        )}
      </div>

      {/* Abas rápidas: Todos | Entregas | Pronta Entrega */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setAbaLista('todos')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
            abaLista === 'todos'
              ? 'bg-[#4E342E] text-white border-[#4E342E]'
              : 'bg-white text-[#5D4037] border-[#E5DDD5] hover:bg-[#FAF7F4]'
          }`}
        >
          Todos os pedidos ({pedidos.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaLista('entregas')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
            abaLista === 'entregas'
              ? 'bg-[#4E342E] text-white border-[#4E342E]'
              : 'bg-white text-[#5D4037] border-[#E5DDD5] hover:bg-[#FAF7F4]'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          Entregas / Aguardando confirmação ({totalAguardandoEntrega})
        </button>

        <button
          type="button"
          onClick={() => setAbaLista('pronta-entrega')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
            abaLista === 'pronta-entrega'
              ? 'bg-emerald-700 text-white border-emerald-700'
              : 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50'
          }`}
        >
          <PackageCheck className="w-3.5 h-3.5" />
          Pronta Entrega ({totalProntaEntrega})
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#6D4C41] uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" />
          Filtros de consulta
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#8D6E63] absolute left-3 top-2.5" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar número, cliente, produto ou material..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D7CCC8] focus:outline-none focus:border-[#4E342E]"
            />
          </div>

          <select
            value={situacao}
            onChange={(e) => setSituacao(e.target.value)}
            className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#4E342E]"
          >
            <option value="Todas">Situação: Todas</option>
            {TODAS_SITUACOES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={vendedorFiltro}
            onChange={(e) => setVendedorFiltro(e.target.value)}
            className="rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#4E342E]"
          >
            <option value="Todos">Vendedor: Todos</option>
            {vendedoresDisponiveis.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              title="Data inicial"
              className="rounded-lg border border-[#D7CCC8] px-2 py-2 text-xs focus:outline-none focus:border-[#4E342E]"
            />
            <input
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
              title="Data final"
              className="rounded-lg border border-[#D7CCC8] px-2 py-2 text-xs focus:outline-none focus:border-[#4E342E]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-[#5D4037]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={incluirTeste}
              onChange={(e) => setIncluirTeste(e.target.checked)}
              className="rounded border-[#D7CCC8] accent-[#4E342E]"
            />
            Incluir pedidos TESTE
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={somenteAtrasados}
              onChange={(e) => setSomenteAtrasados(e.target.checked)}
              className="rounded border-[#D7CCC8] accent-red-600"
            />
            Mostrar somente pedidos atrasados
          </label>
          <span className="ml-auto text-[#8D6E63]">
            {pedidosFiltrados.length} pedido(s) encontrado(s)
          </span>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F4] text-[#5D4037] border-b border-[#E5DDD5] text-xs uppercase">
              <tr>
                <th className="py-3 px-4">Pedido</th>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">Vendedor</th>
                <th className="py-3 px-4">Situação</th>
                <th className="py-3 px-4">Prazo / Retirada</th>
                <th className="py-3 px-4 text-right">Valor Vendido</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9E1]">
              {pedidosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#8D6E63]">
                    Nenhum pedido encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                pedidosFiltrados.map((p) => {
                  const atrasado = !p.prontaEntrega && pedidoEstaAtrasado(p);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelecionarPedido(p)}
                      className="hover:bg-[#FCFBF9] cursor-pointer transition"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#3E2723] flex flex-wrap items-center gap-1.5">
                          {p.numero}
                          {p.modoTeste ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                              TESTE
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EFE9E1] text-[#5D4037]">
                              REAL
                            </span>
                          )}
                          {p.prontaEntrega && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              PRONTA ENTREGA
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8D6E63]">
                          Venda: {formatarDataCurta(p.dataVenda)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#2C221E]">
                          {p.cliente || 'Sem cliente'}
                        </div>
                        <div className="text-xs text-[#8D6E63]">
                          {p.itens.length} item(ns) • {p.quantidadeTotalSolicitada} un.
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#5D4037]">{p.vendedor || '—'}</td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${corBadgeStatus(
                              p.status
                            )}`}
                          >
                            {textoStatusPedido(p)}
                          </span>
                          {atrasado && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-800">
                              <AlertTriangle className="w-3 h-3" /> Atrasado
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5D4037]">
                        {p.prontaEntrega ? (
                          p.modalidadeProntaEntrega === 'retirada' ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                              <Clock className="w-3.5 h-3.5" />
                              Retirada: {formatarDataCurta(p.dataRetirada || p.prazoValidado)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                              <Truck className="w-3.5 h-3.5" />
                              Entrega direta
                            </span>
                          )
                        ) : p.prazoValidado ? (
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Clock className="w-3.5 h-3.5 text-[#8D6E63]" />
                            {formatarDataCurta(p.prazoValidado)}
                          </span>
                        ) : (
                          <span className="text-[#8D6E63]">Aguardando aprovação</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#3E2723]">
                        {formatarMoeda(p.valorTotalVendido)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelecionarPedido(p);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4E342E] hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" /> Abrir
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
