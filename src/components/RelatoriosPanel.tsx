import React from 'react';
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

export function RelatoriosPanel({ pedidos }: RelatoriosPanelProps) {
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

    const linhas = pedidos.map((p) => {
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
    a.download = `personaliza-relatorio-${new Date().toISOString().slice(0, 10)}.csv`;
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

      <div className="bg-white rounded-xl border border-[#E5DDD5] p-5 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAF7F4] text-[#5D4037] border-b border-[#E5DDD5]">
            <tr>
              <th className="py-2.5 px-3">Pedido</th>
              <th className="py-2.5 px-3">Cliente</th>
              <th className="py-2.5 px-3">Vendedor</th>
              <th className="py-2.5 px-3">Situação</th>
              <th className="py-2.5 px-3">Lead Time (Útil)</th>
              <th className="py-2.5 px-3">OTIF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9E1]">
            {pedidos.map((p) => {
              const otif = avaliarOtifPedido(p);
              return (
                <tr key={p.id}>
                  <td className="py-2.5 px-3 font-semibold">{p.numero}</td>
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
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}