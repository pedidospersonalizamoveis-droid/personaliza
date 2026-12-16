export type StatusPedido =
  | 'Rascunho'
  | 'Registrado'
  | 'Em análise técnica'
  | 'Pendente'
  | 'Aprovado'
  | 'Liberado'
  | 'Em produção'
  | 'Concluído'
  | 'Em expedição'
  | 'Entregue'
  | 'Cancelado';

export type PerfilUsuario = 'ADMIN' | 'OPERACIONAL' | 'ANALISE_TECNICA' | 'COMERCIAL';

export interface PermissoesUsuario {
  dashboard: boolean;
  pedidos: boolean;
  cadastrarPedido: boolean;
  editarPedido: boolean;
  analiseTecnica: boolean;
  aprovacaoTecnica: boolean;
  liberarProducao: boolean;
  atualizarEtapas: boolean;
  expedicao: boolean;
  entregas: boolean;
  painelVendas: boolean;
  relatorios: boolean;
  clientes?: boolean;
  cadastros: boolean;
  indicadores: boolean;
  gerenciarUsuarios: boolean;
}

export interface UsuarioSistema {
  id: string;
  slotLabel: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  permissoes: PermissoesUsuario;
  ultimoAcesso?: string;
}

export interface AnexoProduto {
  nome: string;
  url: string;
  tipo: string;
  tamanho: number;
}

export interface ItemPedido {
  id: string;
  produto: string;
  natureza: 'Personalizado' | 'Padrão' | 'Pronta entrega';
  quantidade: number;
  valorUnitario: number;
  desconto: number;
  larguraCm: string;
  alturaCm: string;
  profundidadeCm: string;
  espessuraMm: string;
  material: string;
  cor: string;
  acabamento: string;
  componentes: string;
  tecido: string;
  iluminacao: string;
  medidasAdicionais: string;
  detalhes: string;
  exigeAprovacaoCliente: boolean;
  anexos: AnexoProduto[];
}

export interface RegistroEtapa {
  etapa: StatusPedido;
  inicioEm: string;
  conclusaoEm?: string;
  responsavelEmail: string;
  responsavelNome: string;
  observacao?: string;
}

export interface EntregaParcial {
  id: string;
  dataEntrega: string;
  quantidadeEntregue: number;
  responsavelNome: string;
  observacao?: string;
}

export interface HistoricoMovimentacao {
  id: string;
  pedidoId: string;
  numeroPedido: string;
  acao: string;
  etapaAnterior: StatusPedido | 'Novo';
  novaEtapa: StatusPedido;
  usuarioNome: string;
  usuarioEmail: string;
  dataHora: string;
  justificativa?: string;
}

export interface Pedido {
  id: string;
  numero: string;
  modoTeste: boolean;
  prontaEntrega?: boolean;
  modalidadeProntaEntrega?: 'retirada' | 'entrega';
  dataRetirada?: string;
  dataVenda: string;
  cliente: string;
  telefone: string;
  vendedor: string;
  canalVenda: string;
  valorTotalVendido: number;
  observacoesVenda: string;
  itens: ItemPedido[];
  prazoSolicitado: string;
  prazoValidado: string;
  tipoEntrega: string;
  montagem: string;
  enderecoEntrega: string;
  observacoesEntrega: string;
  clienteAprovouEspecificacoes: boolean;
  status: StatusPedido;
  motivoPendencia?: string;
  motivoCancelamento?: string;
  etapas: RegistroEtapa[];
  entregas: EntregaParcial[];
  dataEntregaEfetiva?: string;
  quantidadeTotalSolicitada: number;
  quantidadeTotalEntregue: number;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ItemCadastro {
  id: string;
  nome: string;
  ativo: boolean;
  telefone?: string;
  email?: string;
  cpfCnpj?: string;
  endereco?: string;
  observacao?: string;
}

export type CategoriaCadastro =
  | 'vendedores'
  | 'clientes'
  | 'produtos'
  | 'materiais'
  | 'cores'
  | 'acabamentos'
  | 'componentes'
  | 'canaisVenda'
  | 'formasEntrega'
  | 'tiposMontagem';

export interface NotificacaoSistema {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: 'info' | 'alerta' | 'sucesso' | 'atraso';
  pedidoNumero?: string;
  permissaoAlvo: keyof PermissoesUsuario;
  lida: boolean;
  dataHora: string;
}

export interface ConfiguracaoCalendario {
  horaInicio: number;
  horaFim: number;
  diasUteis: number[];
  feriados: string[];
}
