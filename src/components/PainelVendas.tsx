import React, { useMemo, useState } from 'react';
import { Pedido } from '../types/personaliza';
import { formatarDataCurta, formatarMoeda } from '../utils/metrics';

interface PainelVendasProps {
  pedidos: Pedido[];
}

function obterDataLocalISO() {
  const d = new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function prontaEntregaLiberadaNoPainel(p: Pedido, hojeISO: string): boolean {
  if (!p.prontaEntrega) return true;
  if (p.status === 'Cancelado') return true;
  if (p.status === 'Entregue') return true;
  if (p.modalidadeProntaEntrega === 'retirada' && p.dataRetirada && p.dataRetirada <= hojeISO) {
    return true;
  }
  return false;
}

export function PainelVendas({ pedidos }: PainelVendasProps) {
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [vendedor, setVendedor] = useState('');
  const [canal, setCanal] = useState('');
  const [incluirTeste, setIncluirTeste] = useState(false);

  const hojeISO = obterDataLocalISO();

  const aguardandoConfirmacaoProntaEntrega = useMemo(() => {
    return pedidos.filter((p) => {
      if (!incluirTeste && p.modoTeste) return false;
      if (p.status === 'Rascunho' || p.status === 'Cancelado') return false;
      return Boolean(p.prontaEntrega) && !prontaEntregaLiberadaNoPainel(p, hojeISO);
    }).length;
  }, [pedidos, incluirTeste, hojeISO]);

  const filtrados = useMemo(() => {
    return pedidos.filter((p) => {
      if (!incluirTeste && p.modoTeste) return false;
      if (p.status === 'Rascunho') return false;
      if (!prontaEntregaLiberadaNoPainel(p, hojeISO)) return false;
      if (de && p.dataVenda < de) return false;
      if (ate && p.dataVenda > ate) return false;
      if (vendedor && !p.vendedor.toLowerCase().includes(vendedor.toLowerCase())) return false;
      if (canal && !p.canalVenda.toLowerCase().includes(canal.toLowerCase())) return false;
      return true;
    });
  }, [pedidos, de, ate, vendedor, canal, incluirTeste, hojeISO]);

  const vendasAtivas = useMemo(
    () => filtrados.filter((p) => p.status !== 'Cancelado'),
    [filtrados]
  );
  const cancelados = useMemo(
    () => filtrados.filter((p) => p.status === 'Cancelado'),
    [filtrados]
  );

  const vendidoLiquido = vendasAtivas.reduce((acc, p) => acc + p.valorTotalVendido, 0);
  const ticketMedio = vendasAtivas.length > 0 ? vendidoLiquido / vendasAtivas.length : 0;
  const valorCancelado = cancelados.reduce((acc, p) => acc + p.valorTotalVendido, 0);

  const porVendedor = useMemo(() => {
    const mapa = new Map<string, { qtd: number; total: number }>();
    vendasAtivas.forEach((p) => {
      const k = p.vendedor || 'Não informado';
      const atual = mapa.get(k) || { qtd: 0, total: 0 };
      mapa.set(k, { qtd: atual.qtd + 1, total: atual.total + p.valorTotalVendido });
    });
    return Array.from(mapa.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [vendasAtivas]);

  const porCanal = useMemo(() => {
    const mapa = new Map<string, { qtd: number; total: number }>();
    vendasAtivas.forEach((p) => {
      const k = p.canalVenda || 'Não informado';
      const atual = mapa.get(k) || { qtd: 0, total: 0 };
      mapa.set(k, { qtd: atual.qtd + 1, total: atual.total + p.valorTotalVendido });
    });
    return Array.from(mapa.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [vendasAtivas]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-[#3E2723]">Painel de vendas</h1>
        <p className="text-sm text-[#795548]">
          Uma visão real do período, sem confundir pedido vendido com faturamento ou recebimento.
        </p>
      </div>

      {aguardandoConfirmacaoProntaEntrega > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Há <strong>{aguardandoConfirmacaoProntaEntrega}</strong> venda(s) a pronta entrega
          aguardando confirmação de entrega ou data de retirada (entrarão automaticamente neste
          painel assim que forem finalizadas).
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#E5DDD5] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-[#5D4037] mb-1">De</label>
          <input
            type="date"
            value={de}
            onChange={(e) => setDe(e.target.value)}
            className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5D4037] mb-1">Até</label>
          <input
            type="date"
            value={ate}
            onChange={(e) => setAte(e.target.value)}
            className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5D4037] mb-1">Vendedor</label>
          <input
            type="text"
            value={vendedor}
            onChange={(e) => setVendedor(e.target.value)}
            placeholder="Filtrar vendedor..."
            className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#5D4037] mb-1">Canal</label>
          <input
            type="text"
            value={canal}
            onChange={(e) => setCanal(e.target.value)}
            placeholder="Filtrar canal..."
            className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-[#5D4037] pb-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={incluirTeste}
            onChange={(e) => setIncluirTeste(e.target.checked)}
            className="rounded accent-purple-700"
          />
          Incluir pedidos TESTE
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-4">
          <div className="text-xs text-[#8D6E63]">Vendido líquido</div>
          <div className="text-xl font-bold text-[#3E2723] mt-1">
            {formatarMoeda(vendidoLiquido)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-4">
          <div className="text-xs text-[#8D6E63]">Pedidos vendidos</div>
          <div className="text-xl font-bold text-[#3E2723] mt-1">{vendasAtivas.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-4">
          <div className="text-xs text-[#8D6E63]">Ticket médio</div>
          <div className="text-xl font-bold text-[#3E2723] mt-1">
            {formatarMoeda(ticketMedio)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-4">
          <div className="text-xs text-[#8D6E63]">Cancelado (separado)</div>
          <div className="text-xl font-bold text-red-700 mt-1">
            {formatarMoeda(valorCancelado)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-4">
          <div className="text-xs text-[#8D6E63]">Pedidos cancelados</div>
          <div className="text-xl font-bold text-red-700 mt-1">{cancelados.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#3E2723]">Por vendedor</h2>
          {porVendedor.length === 0 ? (
            <p className="text-xs text-[#8D6E63]">Sem distribuição disponível neste período.</p>
          ) : (
            <div className="divide-y divide-[#EFE9E1] text-sm">
              {porVendedor.map(([nome, dados]) => (
                <div key={nome} className="py-2 flex justify-between">
                  <span>
                    {nome} <span className="text-xs text-[#8D6E63]">({dados.qtd} ped.)</span>
                  </span>
                  <span className="font-semibold text-[#3E2723]">
                    {formatarMoeda(dados.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#3E2723]">Por canal</h2>
          {porCanal.length === 0 ? (
            <p className="text-xs text-[#8D6E63]">Sem distribuição disponível neste período.</p>
          ) : (
            <div className="divide-y divide-[#EFE9E1] text-sm">
              {porCanal.map(([nome, dados]) => (
                <div key={nome} className="py-2 flex justify-between">
                  <span>
                    {nome} <span className="text-xs text-[#8D6E63]">({dados.qtd} ped.)</span>
                  </span>
                  <span className="font-semibold text-[#3E2723]">
                    {formatarMoeda(dados.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detalhamento dos pedidos e produtos comprados */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] overflow-hidden">
        <div className="p-5 border-b border-[#EFE9E1] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#3E2723]">
            Pedidos vendidos no período ({vendasAtivas.length})
          </h2>
        </div>

        {vendasAtivas.length === 0 ? (
          <p className="p-5 text-xs text-[#8D6E63]">
            Nenhum pedido vendido encontrado com os filtros selecionados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF7F4] text-[#5D4037] border-b border-[#E5DDD5] text-xs uppercase">
                <tr>
                  <th className="py-3 px-4">Pedido</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">O que está comprando</th>
                  <th className="py-3 px-4">Vendedor / Canal</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9E1]">
                {vendasAtivas.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FCFBF9]">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-[#3E2723] flex items-center gap-1.5">
                        {p.numero}
                        {p.modoTeste && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                            TESTE
                          </span>
                        )}
                        {p.prontaEntrega && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            PRONTA ENTREGA
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#8D6E63]">
                        {formatarDataCurta(p.dataVenda)}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#2C221E]">
                      {p.cliente || 'Não informado'}
                    </td>
                    <td className="py-3 px-4">
                      {p.itens && p.itens.length > 0 ? (
                        <ul className="space-y-0.5 text-xs text-[#3E2723]">
                          {p.itens.map((it) => (
                            <li key={it.id} className="font-medium">
                              {it.produto || 'Produto não informado'} •{' '}
                              <span className="text-[#795548]">{it.quantidade} un.</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-xs text-[#8D6E63]">Sem itens detalhados</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5D4037]">
                      <div>{p.vendedor || '—'}</div>
                      <div className="text-[#8D6E63]">{p.canalVenda || '—'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#EFE9E1] text-[#4E342E]">
                        {p.prontaEntrega && p.status !== 'Entregue' ? 'Entregue' : p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#3E2723] whitespace-nowrap">
                      {formatarMoeda(p.valorTotalVendido)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="p-3.5 rounded-xl bg-[#EFE9E1] text-xs text-[#5D4037]">
        Valor vendido não é valor faturado ou recebido. Pedidos TESTE e rascunhos não representam
        vendas reais.
      </div>
    </div>
  );
}
