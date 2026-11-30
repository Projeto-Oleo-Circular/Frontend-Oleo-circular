import api from "./api";

export type AcaoHistoricoAdmin =
  | "CRIAR"
  | "EDITAR"
  | "APROVAR"
  | "REJEITAR"
  | "ATUALIZAR_STATUS"
  | "EXCLUIR";

export type EntidadeHistoricoAdmin =
  | "PARCEIRO"
  | "PONTO_COLETA"
  | "SOLICITACAO_COLETA"
  | "PARCEIRO_INDICADOR"
  | "ADMIN";

export interface HistoricoMovimentacao {
  id: number;
  adminId: number | null;
  adminNome: string;
  adminEmail: string;
  acao: AcaoHistoricoAdmin;
  entidade: EntidadeHistoricoAdmin;
  entidadeId: number | null;
  descricao: string;
  detalhes: Record<string, unknown> | null;
  criadoEm: string;
}

export interface ListarHistoricoParams {
  entidade?: EntidadeHistoricoAdmin | "";
  acao?: AcaoHistoricoAdmin | "";
  busca?: string;
  page?: number;
  limit?: number;
}

export interface ListarHistoricoResponse {
  items: HistoricoMovimentacao[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const adminHistoricoService = {
  async listar(
    params: ListarHistoricoParams = {}
  ): Promise<ListarHistoricoResponse> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        query.append(key, String(value));
      }
    });

    const response = await api.get<ListarHistoricoResponse>(
      `/admin/historico?${query.toString()}`
    );
    return response.data;
  },
};

