import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Truck,
  XCircle,
  History,
  Play,
  ShieldCheck,
  Store,
  MapPin,
  PackageCheck,
} from 'lucide-react';
import {
  HistoricoMovimentacao,
  Pedido,
  StatusPedido,
  UsuarioSistema,
} from '../types/personaliza';
import {
  avaliarOtifPedido,
  calcularHorasCorridas,
  formatarDataCurta,
  formatarDataHora,
  formatarDuracao,
  formatarMoeda,
  pedidoEstaAtrasado,
} from '../utils/metrics';
import { corBadgeStatus } from './PedidosList';

interface PedidoDetalhesProps {
  pedido: Pedido;
  historico: HistoricoMovimentacao[];
  usuarioAtual: UsuarioSistema;
  onVoltar: () => void;
  onAvancarEtapa: (params: {
    pedido: Pedido;
    novaEtapa: StatusPedido;
    acao: string;
    observacao?: string;
    prazoValidado?: string;
    quantidadeEntregueAgora?: number;
  }) => Promise<void>;
}

const FLUXO_PRINCIPAL: StatusPedido[] = [
  'Registrado',
  'Em análise técnica',
  'Aprovado',
  'Liberado',
  'Em produção',
  'Concluído',
  'Em expedição',
  'Entregue',
];

const FLUXO_PRONTA_ENTREGA: StatusPedido[] = ['Registrado', 'Em expedição', 'Entregue'];

export function PedidoDetalhes({
  pedido,
  historico,
  usuarioAtual,
  onVoltar,
  onAvancarEtapa,
}: PedidoDetalhesProps) {
  const [prazoValidadoInput, setPrazoValidadoInput] = useState(
    pedido.prazoValidado || pedido.prazoSolicitado || ''
  );
  const [observacaoAcao, setObservacaoAcao] = useState('');
  const [qtdEntregaInput, setQtdEntregaInput] = useState<number>(
    Math.max(1, pedido.quantidadeTotalSolicitada - pedido.quantidadeTotalEntregue)
  );
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  const perms = usuarioAtual.permissoes;
  const atrasado = !pedido.prontaEntrega && pedidoEstaAtrasado(pedido);
  const otif = avaliarOtifPedido(pedido);
  const historicoDoPedido = historico.filter((h) => h.pedidoId === pedido.id);
  const ehRetiradaPronta =
    Boolean(pedido.prontaEntrega) && pedido.modalidadeProntaEntrega === 'retirada';
  const ehEntregaPronta =
    Boolean(pedido.prontaEntrega) && pedido.modalidadeProntaEntrega === 'entrega';

  const fluxoExibicao = pedido.prontaEntrega ? FLUXO_PRONTA_ENTREGA : FLUXO_PRINCIPAL;

  function rotuloEtapa(etapa: StatusPedido) {
    if (!pedido.prontaEntrega) return etapa;
    if (etapa === 'Registrado') return 'Venda (Pronta Entrega)';
    if (etapa === 'Em expedição') {
      return ehRetiradaPronta ? 'Aguardando Retirada' : 'Aguardando Entrega';
    }
    if (etapa === 'Entregue') {
      return ehRetiradaPronta ? 'Retirado / Finalizado' : 'Entregue';
    }
    return etapa;
  }

  async function executarAcao(
    novaEtapa: StatusPedido,
    acao: string,
    opcoes?: { exigirJustificativa?: boolean; exigirPrazo?: boolean; entrega?: boolean }
  ) {
    setErroAcao(null);
    if (opcoes?.exigirJustificativa && !observacaoAcao.trim()) {
      setErroAcao('Informe a justificativa ou observação antes de executar esta ação.');
      return;
    }
    if (opcoes?.exigirPrazo && !prazoValidadoInput) {
      setErroAcao('Defina o Prazo Validado pela empresa para aprovar o pedido.');
      return;
    }

    setProcessando(true);
    try {
      await onAvancarEtapa({
        pedido,
        novaEtapa,
        acao,
        observacao: observacaoAcao.trim() || undefined,
        prazoValidado: opcoes?.exigirPrazo ? prazoValidadoInput : undefined,
        quantidadeEntregueAgora: opcoes?.entrega ? qtdEntregaInput : undefined,
      });
      setObservacaoAcao('');
    } finally {
      setProcessando(false);
    }
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Topo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onVoltar}
            className="p-2 rounded-lg border border-[#D7CCC8] bg-white hover:bg-[#FAF7F4] text-[#4E342E]"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[#3E2723]">{pedido.numero}</h1>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${corBadgeStatus(
                  pedido.status
                )}`}
              >
                {pedido.prontaEntrega && pedido.status === 'Em expedição'
                  ? ehRetiradaPronta
                    ? 'Aguardando retirada'
                    : 'Aguardando entrega'
                  : pedido.status}
              </span>
              {pedido.prontaEntrega && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  <PackageCheck className="w-3.5 h-3.5" /> Pronta Entrega
                </span>
              )}
              {atrasado && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-red-800">
                  <AlertTriangle className="w-3.5 h-3.5" /> Atrasado
                </span>
              )}
            </div>
            <p className="text-xs text-[#795548] mt-0.5">
              Cliente: <strong>{pedido.cliente}</strong> • Vendedor: {pedido.vendedor} • Valor:{' '}
              <strong>{formatarMoeda(pedido.valorTotalVendido)}</strong>
            </p>
          </div>
        </div>

        <div className="text-right text-xs text-[#5D4037]">
          {pedido.prontaEntrega ? (
            ehRetiradaPronta ? (
              <div className="font-semibold text-emerald-800">
                Retirada na loja: {formatarDataCurta(pedido.dataRetirada || pedido.prazoValidado)}
              </div>
            ) : (
              <div className="font-semibold text-[#3E2723]">
                Entrega direta (Pronta entrega)
              </div>
            )
          ) : (
            <>
              <div>Prazo solicitado: {formatarDataCurta(pedido.prazoSolicitado)}</div>
              <div className="font-semibold text-[#3E2723]">
                Prazo validado: {formatarDataCurta(pedido.prazoValidado)}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Resumo de Entrega / Retirada para Pronta Entrega */}
      {pedido.prontaEntrega && (
        <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
          {ehRetiradaPronta ? (
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-emerald-700" />
              <span>
                <strong>Retirada na loja</strong> agendada para{' '}
                <strong>{formatarDataCurta(pedido.dataRetirada || pedido.prazoValidado)}</strong>.
                {pedido.status !== 'Entregue' &&
                  ' A venda será finalizada automaticamente nesta data ou ao confirmar a retirada abaixo.'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-700" />
              <span>
                <strong>Endereço de entrega:</strong> {pedido.enderecoEntrega || 'Não informado'}
                {pedido.observacoesEntrega ? ` • Obs.: ${pedido.observacoesEntrega}` : ''}
              </span>
            </div>
          )}
          {ehEntregaPronta && pedido.status !== 'Entregue' && (
            <span className="font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
              Aguardando confirmação para entrar no Painel de Vendas
            </span>
          )}
        </div>
      )}

      {/* Painel de Ações Controladas (Avanço Manual) */}
      {pedido.status !== 'Entregue' && pedido.status !== 'Cancelado' && (
        <div className="bg-white rounded-xl border border-[#D7CCC8] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#3E2723]">
            <Play className="w-4 h-4 text-[#6D4C41]" />
            Ações autorizadas para a etapa atual ({rotuloEtapa(pedido.status)})
          </div>

          {erroAcao && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {erroAcao}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5D4037] mb-1">
                Observação / Justificativa (obrigatória para pendência ou cancelamento)
              </label>
              <input
                type="text"
                value={observacaoAcao}
                onChange={(e) => setObservacaoAcao(e.target.value)}
                placeholder="Registre detalhes da movimentação..."
                className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
              />
            </div>

            {pedido.status === 'Em análise técnica' && perms.aprovacaoTecnica && (
              <div>
                <label className="block text-xs font-medium text-[#5D4037] mb-1">
                  Definir Prazo Validado pela empresa *
                </label>
                <input
                  type="date"
                  value={prazoValidadoInput}
                  onChange={(e) => setPrazoValidadoInput(e.target.value)}
                  className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                />
              </div>
            )}

            {pedido.status === 'Em expedição' &&
              (perms.entregas || (ehRetiradaPronta && perms.editarPedido)) && (
                <div>
                  <label className="block text-xs font-medium text-[#5D4037] mb-1">
                    {ehRetiradaPronta ? 'Quantidade retirada agora' : 'Quantidade entregue agora'}{' '}
                    (restante:{' '}
                    {Math.max(
                      0,
                      pedido.quantidadeTotalSolicitada - pedido.quantidadeTotalEntregue
                    )}{' '}
                    de {pedido.quantidadeTotalSolicitada})
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={pedido.quantidadeTotalSolicitada}
                    value={qtdEntregaInput}
                    onChange={(e) => setQtdEntregaInput(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#D7CCC8] px-3 py-2 text-sm"
                  />
                </div>
              )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {pedido.status === 'Rascunho' && perms.cadastrarPedido && (
              <button
                type="button"
                disabled={processando}
                onClick={() => executarAcao('Registrado', 'Pedido registrado')}
                className="px-4 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-semibold"
              >
                REGISTRAR PEDIDO
              </button>
            )}

            {(pedido.status === 'Registrado' || pedido.status === 'Pendente') &&
              (perms.analiseTecnica || perms.cadastrarPedido) && (
                <button
                  type="button"
                  disabled={processando}
                  onClick={() =>
                    executarAcao('Em análise técnica', 'Iniciada análise técnica')
                  }
                  className="px-4 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-semibold"
                >
                  INICIAR ANÁLISE TÉCNICA
                </button>
              )}

            {pedido.status === 'Em análise técnica' && perms.aprovacaoTecnica && (
              <>
                <button
                  type="button"
                  disabled={processando}
                  onClick={() =>
                    executarAcao('Aprovado', 'Pedido aprovado tecnicamente', {
                      exigirPrazo: true,
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                >
                  APROVAR PEDIDO
                </button>
                <button
                  type="button"
                  disabled={processando}
                  onClick={() =>
                    executarAcao('Pendente', 'Solicitada correção / pendência técnica', {
                      exigirJustificativa: true,
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold"
                >
                  SOLICITAR CORREÇÃO (PENDENTE)
                </button>
              </>
            )}

            {pedido.status === 'Aprovado' && perms.liberarProducao && (
              <button
                type="button"
                disabled={processando}
                onClick={() => executarAcao('Liberado', 'Liberado para produção')}
                className="px-4 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-semibold"
              >
                LIBERAR PARA PRODUÇÃO
              </button>
            )}

            {pedido.status === 'Liberado' && perms.atualizarEtapas && (
              <button
                type="button"
                disabled={processando}
                onClick={() => executarAcao('Em produção', 'Produção iniciada')}
                className="px-4 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-semibold"
              >
                INICIAR PRODUÇÃO
              </button>
            )}

            {pedido.status === 'Em produção' && perms.atualizarEtapas && (
              <button
                type="button"
                disabled={processando}
                onClick={() => executarAcao('Concluído', 'Produção concluída')}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                CONCLUIR PRODUÇÃO
              </button>
            )}

            {pedido.status === 'Concluído' && perms.expedicao && (
              <button
                type="button"
                disabled={processando}
                onClick={() => executarAcao('Em expedição', 'Enviado para expedição')}
                className="px-4 py-2 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-semibold"
              >
                ENVIAR PARA EXPEDIÇÃO
              </button>
            )}

            {pedido.status === 'Em expedição' &&
              (ehRetiradaPronta ? perms.entregas || perms.editarPedido : perms.entregas) && (
                <button
                  type="button"
                  disabled={processando}
                  onClick={() =>
                    executarAcao(
                      'Entregue',
                      ehRetiradaPronta
                        ? 'Retirada na loja confirmada'
                        : 'Entrega confirmada',
                      { entrega: true }
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                >
                  {ehRetiradaPronta ? (
                    <>
                      <Store className="w-3.5 h-3.5" /> CONFIRMAR RETIRADA NA LOJA
                    </>
                  ) : (
                    <>
                      <Truck className="w-3.5 h-3.5" /> CONFIRMAR ENTREGA
                    </>
                  )}
                </button>
              )}

            {(perms.editarPedido || perms.aprovacaoTecnica) && (
              <button
                type="button"
                disabled={processando}
                onClick={() =>
                  executarAcao('Cancelado', 'Pedido cancelado', {
                    exigirJustificativa: true,
                  })
                }
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold ml-auto"
              >
                <XCircle className="w-3.5 h-3.5" /> CANCELAR PEDIDO
              </button>
            )}
          </div>
        </div>
      )}

      {/* Resultado OTIF / Finalização (quando entregue) */}
      {pedido.status === 'Entregue' && (
        <div
          className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            pedido.prontaEntrega || otif.otif
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5" />
            <div>
              <div className="text-sm font-bold">
                {pedido.prontaEntrega
                  ? ehRetiradaPronta
                    ? 'VENDA FINALIZADA — RETIRADA NA LOJA (PRONTA ENTREGA)'
                    : 'VENDA FINALIZADA — ENTREGA CONFIRMADA (PRONTA ENTREGA)'
                  : `OTIF: ${otif.otif ? 'POSITIVO (On Time & In Full)' : 'NEGATIVO'}`}
              </div>
              <div className="text-xs">
                {pedido.prontaEntrega
                  ? 'Venda contabilizada no Painel de Vendas.'
                  : otif.motivoFalha}
              </div>
            </div>
          </div>
          <div className="text-xs font-medium">
            Finalizado em {formatarDataHora(pedido.dataEntregaEfetiva)} •{' '}
            {pedido.quantidadeTotalEntregue}/{pedido.quantidadeTotalSolicitada} un.
          </div>
        </div>
      )}

      {/* Linha do Tempo Visual */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-4">
        <h2 className="text-base font-bold text-[#3E2723] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#6D4C41]" />
          {pedido.prontaEntrega
            ? 'Fluxo Pronta Entrega (sem produção e aprovação)'
            : 'Linha do Tempo e Lead Time Interno'}
        </h2>

        <div
          className={`grid grid-cols-1 md:grid-cols-2 ${
            pedido.prontaEntrega ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
          } gap-3`}
        >
          {fluxoExibicao.map((nomeEtapa) => {
            const registro = pedido.etapas.find((e) => e.etapa === nomeEtapa);
            const atual = pedido.status === nomeEtapa;
            const concluida = Boolean(registro?.conclusaoEm);
            const horas = registro
              ? calcularHorasCorridas(registro.inicioEm, registro.conclusaoEm)
              : 0;

            return (
              <div
                key={nomeEtapa}
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  atual
                    ? 'border-[#4E342E] bg-[#FAF7F4] ring-1 ring-[#4E342E]/20'
                    : concluida
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-[#EFE9E1] bg-white opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#3E2723]">{rotuloEtapa(nomeEtapa)}</span>
                  {concluida ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : atual ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#4E342E] text-white">
                      ATUAL
                    </span>
                  ) : null}
                </div>
                {registro ? (
                  <>
                    <div className="text-[#5D4037]">Resp.: {registro.responsavelNome}</div>
                    <div className="text-[#8D6E63]">Início: {formatarDataHora(registro.inicioEm)}</div>
                    <div className="text-[#8D6E63]">
                      Fim: {registro.conclusaoEm ? formatarDataHora(registro.conclusaoEm) : 'Em andamento'}
                    </div>
                    <div className="font-semibold text-[#3E2723]">
                      Tempo: {formatarDuracao(horas)}
                    </div>
                  </>
                ) : (
                  <div className="text-[#8D6E63] pt-2">
                    {pedido.prontaEntrega && pedido.status === 'Entregue'
                      ? 'Etapa dispensada'
                      : 'Etapa futura'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Produtos do Pedido */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-3">
        <h2 className="text-base font-bold text-[#3E2723]">Produtos e Especificações</h2>
        <div className="divide-y divide-[#EFE9E1]">
          {pedido.itens.map((it, idx) => (
            <div key={it.id} className="py-3 text-sm space-y-1">
              <div className="flex justify-between font-semibold text-[#3E2723]">
                <span>
                  {idx + 1}. {it.produto} ({it.natureza}) — {it.quantidade} un.
                </span>
                <span>{formatarMoeda(it.quantidade * it.valorUnitario - it.desconto)}</span>
              </div>
              <div className="text-xs text-[#6D4C41]">
                Medidas: L {it.larguraCm || '—'} x A {it.alturaCm || '—'} x P{' '}
                {it.profundidadeCm || '—'} cm ({it.espessuraMm || '—'} mm) • Material:{' '}
                {it.material || '—'} • Cor: {it.cor || '—'} • Acabamento: {it.acabamento || '—'}
              </div>
              {(it.medidasAdicionais || it.detalhes) && (
                <div className="text-xs text-[#8D6E63]">
                  {it.medidasAdicionais} {it.detalhes ? `• ${it.detalhes}` : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Histórico Imutável */}
      <div className="bg-white rounded-xl border border-[#E5DDD5] p-6 space-y-3">
        <h2 className="text-base font-bold text-[#3E2723] flex items-center gap-2">
          <History className="w-4 h-4 text-[#6D4C41]" />
          Histórico do Pedido (Auditoria)
        </h2>
        {historicoDoPedido.length === 0 ? (
          <p className="text-xs text-[#8D6E63]">Nenhuma movimentação registrada ainda.</p>
        ) : (
          <div className="space-y-2">
            {historicoDoPedido.map((h) => (
              <div
                key={h.id}
                className="p-3 rounded-lg bg-[#FAF7F4] border border-[#EFE9E1] text-xs flex flex-wrap justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-[#3E2723]">{h.acao}</span>{' '}
                  <span className="text-[#795548]">
                    ({h.etapaAnterior} → {h.novaEtapa})
                  </span>
                  {h.justificativa && (
                    <div className="text-[#5D4037] mt-0.5">Obs.: {h.justificativa}</div>
                  )}
                </div>
                <div className="text-right text-[#8D6E63]">
                  <div>{h.usuarioNome}</div>
                  <div>{formatarDataHora(h.dataHora)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
