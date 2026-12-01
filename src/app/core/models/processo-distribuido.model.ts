export interface ClasseProcesso {
  id: number;
  sigla: string;
  descricao: string;
  numero: number;
  recurso: boolean;
}

export interface Advogado {
  id: number;
  nome: string;
  situacao: string;
  codigoOAB: string;
  ufOAB: string;
  genero: string;
}

export interface IntegranteParte {
  id: number;
  nome: string;
  advogados?: Advogado[];
}

export interface ParteProcesso {
  descricao: string;
  integrantes: IntegranteParte[];
}

export interface ProcessoDistribuido {
  id: number;
  numero: string;
  classe: ClasseProcesso;
  origem: string;
  relator: string;
  nomeCivilRelator: string;
  assunto: string;
  distribuicao: string;
  dataHora: string;
  partes: ParteProcesso[];
}

export interface ProcessosDistribuidosResponse {
  processos: ProcessoDistribuido[];
  total: number;
}

export interface QuantidadeDia {
  dia: number;
  quantidade: number;
}

export interface QuantidadePorMesResponse {
  distribuidos: QuantidadeDia[];
  total: number;
}
