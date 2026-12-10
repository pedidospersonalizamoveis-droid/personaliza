import React, { useMemo, useState } from 'react';
import { Clock, CheckCircle2, AlertTriangle, Activity } from 'lucide-react';
import { Pedido } from '../types/personaliza';
import {
  avaliarOtifPedido,
  calcularLeadTimePorEtapa,
  calcularResumoOtif,
  formatarDuracao,
  pedidoEstaAtrasado,
} from '../utils/metrics';

interface PainelOperacionalProps {
  pedidos: Pedido[];
}

export function PainelOperacional({ pedidos }: PainelOperacionalProps) {
  const [incluirTeste, setIncluirTeste] = useState(true);
  const [usarHorasUteis, setUsarHorasUteis] = useState(true);

  const base = useMemo(
    () =>
      pedidos.filter(
        (p) =>
          (incluirTeste || !p.modoTeste) &&
          p.status !== 'Rascunho' &&
          p.status !== 'Cancelado'
      ),
    [pedidos, incluirTeste]
  );

  const resumoOtif = useMemo(() => calcularResumoOtif(base), [base]);
  const leadTimeEtapas = useMemo(
    () => calcularLeadTimePorEtapa(base, usarHorasUteis),
    [base, usarHorasUteis]
  );

  const contagens = useMemo(() => {
    const porStatus = (s: string) => base.filter((p) => p.status === s).length;
    return {
      total: base.length,
      registrados: porStatus('Registrado'),
      analise: porStatus('Em análise técnica'),
      pendentes: porStatus('Pendente'),
      aprovados: porStatus('Aprovado'),
      liberados: porStatus('Liberado'),
      producao: porStatus('Em produção'),
      expedicao: porStatus('Em expedição'),
      entregues: porStatus('Entregue'),
      atrasados: base.filter((p) => pedidoEstaAtrasado(p)).length,
    };
  }, [base]);

  const entregasAvaliadas = useMemo(
    () => base.filter((p) => p.status === 'Entregue'),
    [base]
  );

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723]">
            Painel Operacional — Lead Time & OTIF
          </h1>
          <p className="text-sm text-[#795548]">
            Indicadores calculados exclusivamente sobre movimentações reais registradas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#5D4037] bg-white px-4 py-2 rounded-xl border border-[#E5DDD5]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={incluirTeste}
              onChange={(e) => setIncluirTeste(e.target.checked)}
              className="rounded accent-purple-700"
            />
            Incluir pedidos TESTE
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={usarHorasUteis}
              onChange={(e) => setUsarHorasUteis(e.target.checked)}
              className="rounded accent-[#4E342E]"
            />
            Calcular em Horas Úteis (Seg-Sex 08h–18h)
          </label>
        </div>
      </div>

      {/* Cards de situação */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Ativos', val: contagens.total, cor: 'text-[#3E2723]' },
          { label: 'Em Análise', val: contagens.analise, cor: 'text-amber-800' },
          { label: 'Em Produção', val: contagens.producao, cor: 'text-[#4E342E]' },
          { label: 'Entregues', val: contagens.entregues, cor: 'text-emerald-700' },
          { label: 'Atrasados', val: contagens.atrasados, cor: 'text-red-700' },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-[#E5DDD5] p-4">
            <div className="text-xs text-[#8D6E63]">{c.label}</div>
            <div className={`text-2xl font-bold mt-1 ${c.cor}`}>{c.val}</div>
          </div>
        ))}
      </div>

      {/* Módulo OTIF */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-4">
        <h2 className="text-base font-bold text-[#3E2723] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          OTIF — On Time In Full
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-[#FAF7F4] border border-[#EFE9E1]">
            <div className="text-xs text-[#8D6E63]">OTIF Geral</div>
            <div className="text-2xl font-bold text-[#3E2723] mt-1">
              {resumoOtif.percentualOtif !== null
                ? `${resumoOtif.percentualOtif.toFixed(1)}%`
                : 'Não disponível'}
            </div>
            <div className="text-[11px] text-[#795548] mt-0.5">
              {resumoOtif.totalOtif} de {resumoOtif.totalElegiveis} elegíveis
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F4] border border-[#EFE9E1]">
            <div className="text-xs text-[#8D6E63]">On Time (No Prazo)</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {resumoOtif.percentualOnTime !== null
                ? `${resumoOtif.percentualOnTime.toFixed(1)}%`
                : 'Não disponível'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F4] border border-[#EFE9E1]">
            <div className="text-xs text-[#8D6E63]">In Full (Completo)</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {resumoOtif.percentualInFull !== null
                ? `${resumoOtif.percentualInFull.toFixed(1)}%`
                : 'Não disponível'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F4] border border-[#EFE9E1]">
            <div className="text-xs text-[#8D6E63]">Falhas (Atraso / Incompleto)</div>
            <div className="text-2xl font-bold text-red-700 mt-1">
              {resumoOtif.totalAtrasados} / {resumoOtif.totalIncompletos}
            </div>
          </div>
        </div>

        {entregasAvaliadas.length > 0 && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF7F4] text-[#5D4037] border-b border-[#E5DDD5]">
                <tr>
                  <th className="py-2 px-3">Pedido</th>
                  <th className="py-2 px-3">Cliente</th>
                  <th className="py-2 px-3">On Time</th>
                  <th className="py-2 px-3">In Full</th>
                  <th className="py-2 px-3">Diagnóstico OTIF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9E1]">
                {entregasAvaliadas.map((p) => {
                  const res = avaliarOtifPedido(p);
                  return (
                    <tr key={p.id}>
                      <td className="py-2 px-3 font-semibold">{p.numero}</td>
                      <td className="py-2 px-3">{p.cliente}</td>
                      <td className="py-2 px-3">{res.onTime ? 'Sim' : 'Não'}</td>
                      <td className="py-2 px-3">{res.inFull ? 'Sim' : 'Não'}</td>
                      <td className="py-2 px-3 text-[#5D4037]">{res.motivoFalha}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lead Time Interno e Gargalos */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-4">
        <h2 className="text-base font-bold text-[#3E2723] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#6D4C41]" />
          Lead Time Médio por Etapa (Gargalos)
        </h2>

        {leadTimeEtapas.length === 0 ? (
          <p className="text-sm text-[#8D6E63]">
            Dados insuficientes: conclua ao menos uma etapa de pedido para medir o Lead Time real.
          </p>
        ) : (
          <div className="space-y-3">
            {leadTimeEtapas.map((lt, idx) => {
              const maxHoras = leadTimeEtapas[0].mediaHoras || 1;
              const largura = Math.max(8, Math.round((lt.mediaHoras / maxHoras) * 100));
              return (
                <div key={lt.etapa} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#3E2723] flex items-center gap-1.5">
                      {idx === 0 && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                      {lt.etapa} ({lt.amostras} amostra(s))
                    </span>
                    <span className="text-[#5D4037]">
                      Média: <strong>{formatarDuracao(lt.mediaHoras)}</strong> (Min:{' '}
                      {formatarDuracao(lt.menorHoras)} | Máx: {formatarDuracao(lt.maiorHoras)})
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#EFE9E1] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        idx === 0 ? 'bg-amber-600' : 'bg-[#6D4C41]'
                      }`}
                      style={{ width: `${largura}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-[#8D6E63]">
        <Activity className="w-3.5 h-3.5" />
        Pedidos rascunho e cancelados são excluídos automaticamente dos cálculos de Lead Time e OTIF.
      </div>
    </div>
  );
}