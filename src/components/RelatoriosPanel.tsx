import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Pedido } from '../types/personaliza';
import {
  avaliarOtifPedido,
  calcularLeadTimeTotalPedido,
  formatarDuracao,
} from '../utils/metrics';

interface RelatoriosPanelProps {
  pedidos: Pedido[];
}

type FiltroAmbiente = 'real' | 'teste' | 'todos';

export function RelatoriosPanel({ pedidos }: RelatoriosPanelProps) {
  const [filtroAmbiente, setFiltroAmbiente] = useState<FiltroAmbiente>('real');

  const contagem = useMemo(() => {
    let real = 0;
    let teste = 0;
    pedidos.forEach((p) => {
      if (p.modoTeste) teste += 1;
      else real += 1;
    });
    return { real, teste, todos: pedidos.length };
  }, [pedidos]);

  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter((p) => {
      if (filtroAmbiente === 'real') return !p.modoTeste;
      if (filtroAmbiente === 'teste') return Boolean(p.modoTeste);
      return true;
    });
  }, [pedidos, filtroAmbiente]);

  function exportarCsv() {
    const cabecalho = [
      'Numero',
      'Ambiente',
      'DataVenda',
      'Cliente',
      'Vendedor',
      'Canal',
      'Situacao',
      'PrazoValidado',
      'ValorVendido',
      'LeadTimeTotal',
      'OTIF',
    ];

    const linhas = pedidosFiltrados.map((p) => {
      const lt = formatarDuracao(calcularLeadTimeTotalPedido(p, true));
      const otif = avaliarOtifPedido(p);
      return [
        p.numero,
        p.modoTeste ? 'TESTE' : 'REAL',
        p.dataVenda,
        `"${p.cliente.replace(/"/g, '""')}"`,
        `"${p.vendedor.replace(/"/g, '""')}"`,
        `"${p.canalVenda.replace(/"/g, '""')}"`,
        p.status,
        p.prazoValidado || '',
        p.valorTotalVendido.toFixed(2),
        lt,
        otif.elegivel ? (otif.otif ? 'SIM' : 'NAO') : 'N/A',
      ].join(';');
    });

    const conteudo = '\uFEFF' + [cabecalho.join(';'), ...linhas].join('\n');
    const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `personaliza-relatorio-${filtroAmbiente}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723]">Relatórios</h1>
          <p className="text-sm text-[#795548]">
            Exporte dados consolidados de pedidos, vendas, Lead Time e OTIF para Excel (CSV) ou PDF.
          </p>
        </div>

        <div className="flex gap-2 no-print">
          <button
            type="button"
            onClick={exportarCsv}
            className="inline-flex items-center gap-2 bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-semibold px-4 py-2.5 rounded-xl"
          >
            <Download className="w-4 h-4" /> Exportar Excel (CSV)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-white border border-[#D7CCC8] hover:bg-[#FAF7F4] text-[#4E342E] text-xs font-semibold px-4 py-2.5 rounded-xl"
          >
            <Printer className="w-4 h-4" /> Imprimir / Salvar PDF
          </button>
        </div>
      </div>

      {/* Seletor de Modo Real / Modo Teste */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-[#E5DDD5] p-3.5 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltroAmbiente('real')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
              filtroAmbiente === 'real'
                ? 'bg-[#4E342E] text-white border-[#4E342E]'
                : 'bg-white text-[#5D4037] border-[#D7CCC8] hover:bg-[#FAF7F4]'
            }`}
          >
            Modo Real ({contagem.real})
          </button>

          <button
            type="button"
            onClick={() => setFiltroAmbiente('teste')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
              filtroAmbiente === 'teste'
                ? 'bg-purple-700 text-white border-purple-700'
                : 'bg-white text-purple-800 border-purple-200 hover:bg-purple-50'
            }`}
          >
            Modo Teste ({contagem.teste})
          </button>

          <button
            type="button"
            onClick={() => setFiltroAmbiente('todos')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
              filtroAmbiente === 'todos'
                ? 'bg-[#3E2723] text-white border-[#3E2723]'
                : 'bg-white text-[#5D4037] border-[#D7CCC8] hover:bg-[#FAF7F4]'
            }`}
          >
            Todos ({contagem.todos})
          </button>
        </div>

        <span className="text-xs text-[#8D6E63]">
          Exibindo {pedidosFiltrados.length} pedido(s)
        </span>
      </div>

      <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAF7F4] text-[#5D4037] border-b border-[#E5DDD5]">
            <tr>
              <th className="py-2.5 px-3">Pedido</th>
              <th className="py-2.5 px-3">Ambiente</th>
              <th className="py-2.5 px-3">Cliente</th>
              <th className="py-2.5 px-3">Vendedor</th>
              <th className="py-2.5 px-3">Situação</th>
              <th className="py-2.5 px-3">Lead Time (Útil)</th>
              <th className="py-2.5 px-3">OTIF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9E1]">
            {pedidosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#8D6E63]">
                  Nenhum pedido encontrado no modo selecionado.
                </td>
              </tr>
            ) : (
              pedidosFiltrados.map((p) => {
                const otif = avaliarOtifPedido(p);
                return (
                  <tr key={p.id}>
                    <td className="py-2.5 px-3 font-semibold">{p.numero}</td>
                    <td className="py-2.5 px-3">
                      {p.modoTeste ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                          TESTE
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#EFE9E1] text-[#5D4037]">
                          REAL
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">{p.cliente}</td>
                    <td className="py-2.5 px-3">{p.vendedor}</td>
                    <td className="py-2.5 px-3">{p.status}</td>
                    <td className="py-2.5 px-3">
                      {formatarDuracao(calcularLeadTimeTotalPedido(p, true))}
                    </td>
                    <td className="py-2.5 px-3">
                      {otif.elegivel ? (otif.otif ? 'Positivo' : 'Negativo') : '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}