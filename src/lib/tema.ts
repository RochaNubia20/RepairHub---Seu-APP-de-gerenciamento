import { StyleSheet } from 'react-native';

// Sistema visual: base neutra, um único acento, status como ponto + texto, 4 tamanhos e 2 pesos, grade de 8 pt.
// As cores vêm do tema escolhido; os estilos são recriados quando o tema muda (ver `estilos`).
export interface Tema {
  nome: string;
  claro: boolean;
  fundo: string;
  degrade: readonly [string, string, string];
  superficie: string;
  superficie2: string;
  barra: string; // barra de abas flutuante
  borda: string;
  bordaForte: string;
  texto: string;
  texto70: string;
  texto50: string;
  primaria: string;
  primariaSuave: string;
  alerta: string;
  perigo: string;
  sucesso: string;
}

const base = { alerta: '#D9A441', perigo: '#E5484D', sucesso: '#3DBE7A' };
const escuro = (
  t: Omit<Tema, 'claro' | 'superficie' | 'superficie2' | 'borda' | 'bordaForte' | 'texto' | 'texto70' | 'texto50' | keyof typeof base> &
    Partial<Tema>,
): Tema => ({
  claro: false,
  superficie: 'rgba(255,255,255,0.05)',
  superficie2: 'rgba(255,255,255,0.08)',
  borda: 'rgba(255,255,255,0.08)',
  bordaForte: 'rgba(255,255,255,0.14)',
  texto: '#F3F5F8',
  texto70: 'rgba(243,245,248,0.70)',
  texto50: 'rgba(243,245,248,0.50)',
  ...base,
  ...t,
});

// Temas disponíveis para a interface.
export const TEMAS = {
  precisao: escuro({
    nome: 'Precisão',
    fundo: '#0A0E14',
    degrade: ['#153D7A', '#0D1B33', '#0A0E14'],
    barra: 'rgba(14,22,38,0.94)',
    primaria: '#3B82F6',
    primariaSuave: 'rgba(59,130,246,0.14)',
  }),
  grafite: escuro({
    nome: 'Grafite',
    fundo: '#08090A',
    degrade: ['#1E1F2E', '#0F1011', '#08090A'],
    barra: 'rgba(15,16,17,0.94)',
    primaria: '#7170FF',
    primariaSuave: 'rgba(113,112,255,0.14)',
  }),
  terminal: escuro({
    nome: 'Terminal',
    fundo: '#080D10',
    degrade: ['#0F2A1E', '#0D1117', '#080D10'],
    barra: 'rgba(13,17,23,0.94)',
    primaria: '#2EA043',
    primariaSuave: 'rgba(57,211,83,0.14)',
    texto: '#C9D1D9',
    texto70: 'rgba(201,209,217,0.72)',
    texto50: 'rgba(201,209,217,0.52)',
  }),
  vintage: escuro({
    nome: 'Vintage',
    fundo: '#100E0A',
    degrade: ['#3A2E16', '#1A1812', '#100E0A'],
    barra: 'rgba(26,24,18,0.94)',
    primaria: '#C9A255',
    primariaSuave: 'rgba(201,162,85,0.16)',
    texto: '#F5F0E8',
    texto70: 'rgba(245,240,232,0.72)',
    texto50: 'rgba(245,240,232,0.52)',
  }),
  claro: {
    nome: 'Claro',
    claro: true,
    fundo: '#F5F1E6',
    degrade: ['#DCE0F5', '#F0EBDE', '#F5F1E6'] as const,
    barra: 'rgba(240,235,222,0.96)',
    superficie: 'rgba(21,24,74,0.05)',
    superficie2: 'rgba(21,24,74,0.08)',
    borda: 'rgba(21,24,74,0.10)',
    bordaForte: 'rgba(21,24,74,0.18)',
    texto: '#15184A',
    texto70: 'rgba(21,24,74,0.72)',
    texto50: 'rgba(21,24,74,0.52)',
    primaria: '#1F2BE0',
    primariaSuave: 'rgba(31,43,224,0.10)',
    alerta: '#B5791A',
    perigo: '#C62828',
    sucesso: '#2E8B57',
  } satisfies Tema,
} as const;
export type NomeTema = keyof typeof TEMAS;
export const TEMA_PADRAO: NomeTema = 'precisao';

// `cores` é o tema em vigor. `aplicarTema` troca os valores no lugar e invalida os estilos.
export let cores: Tema = { ...TEMAS[TEMA_PADRAO] };
let versao = 0;
export function aplicarTema(nome: NomeTema) {
  cores = { ...TEMAS[nome] };
  versao++;
}

// Substitui StyleSheet.create: a folha é recriada na primeira leitura após uma troca de tema,
// então `cores.x` dentro dela acompanha o tema sem mudar o código de cada tela.
export function estilos<T extends StyleSheet.NamedStyles<T>>(fabrica: () => T): T {
  let folha: T | null = null;
  let folhaVersao = -1;
  return new Proxy({} as T, {
    get(_, chave) {
      if (!folha || folhaVersao !== versao) {
        folha = StyleSheet.create(fabrica());
        folhaVersao = versao;
      }
      return folha[chave as keyof T];
    },
  });
}

export const fonte = { regular: 'Inter_500Medium', forte: 'Inter_600SemiBold', marca: 'ZenDots_400Regular' };
export const tamanho = { xs: 12, sm: 14, md: 17, lg: 22 };
export const espaco = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const raio = { chip: 10, input: 12, card: 16 };

// Status: cores contidas, usadas só em pontos e texto, nunca como preenchimento.
export const statusCor: Record<string, string> = {
  recebido: '#8A94A6',
  em_analise: '#5B9DF9',
  aguardando_aprovacao: '#D9A441',
  em_reparo: '#A78BFA',
  pronto: '#3DBE7A',
  entregue: '#38BDF8',
  cancelado: '#E5484D',
};

export const statusRotulo: Record<string, string> = {
  recebido: 'Recebido',
  em_analise: 'Em análise',
  aguardando_aprovacao: 'Aguardando aprovação',
  em_reparo: 'Em reparo',
  pronto: 'Pronto',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};
