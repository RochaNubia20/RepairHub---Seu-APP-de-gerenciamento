// Blocos de interface compartilhados (cabeçalho, campos, botões, seções, estados) e os diálogos com fallback para o navegador.
import type { ReactNode } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, espaco, estilos, fonte, raio, tamanho, TEMAS } from '@/lib/tema';
import { useTema } from '@/lib/temaAtual';

export const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
// A API devolve as datas em UTC (ISO 8601 com Z); aqui elas viram o horário do aparelho.
const dois = (n: number) => String(n).padStart(2, '0');
// '2026-07-14T11:45:00Z' → '14/07 08:45' (em Brasília)
export const dataCurta = (iso: string) => {
  const d = new Date(iso);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)} ${dois(d.getHours())}:${dois(d.getMinutes())}`;
};
// '2026-07-14T11:45:00Z' → '14/07/2026 08:45'
export const data = (iso: string) => dataCurta(iso).replace(' ', `/${new Date(iso).getFullYear()} `);
// No navegador (só desenvolvimento) o Alert do React Native não existe; cai nos diálogos do browser.
export const avisar = (titulo: string, mensagem = '') =>
  Platform.OS === 'web' ? window.alert(`${titulo}\n${mensagem}`) : Alert.alert(titulo, mensagem);
export const alertaErro = (e: unknown, titulo = 'Não foi possível concluir') => avisar(titulo, e instanceof Error ? e.message : '');
export const confirmar = (titulo: string, mensagem: string, aoConfirmar: () => void, destrutivo = false) => {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n${mensagem}`)) aoConfirmar();
    return;
  }
  Alert.alert(titulo, mensagem, [
    { text: 'Voltar', style: 'cancel' },
    { text: titulo, style: destrutivo ? 'destructive' : 'default', onPress: aoConfirmar },
  ]);
};

// Fundo de todas as telas: brilho azul no alto esquerdo que escurece para o fundo.
export const Fundo = ({ children }: { children?: ReactNode }) => {
  const { tema } = useTema();
  const paleta = TEMAS[tema];
  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <LinearGradient
        colors={paleta.degrade}
        locations={[0, 0.45, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View key={tema} style={{ flex: 1 }}>
        {children}
      </View>
    </View>
  );
};

// Cabeçalho das telas de aba: a marca no alto, o contexto da tela como subtítulo.
export function Cabecalho({ subtitulo, direita }: { subtitulo?: string; direita?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.cabecalho, { paddingTop: insets.top + espaco.lg }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.marca}>RepairHub</Text>
        {!!subtitulo && <Text style={s.subtitulo}>{subtitulo}</Text>}
      </View>
      <View style={s.direita}>{direita}</View>
    </View>
  );
}

export function Campo({ rotulo, ...props }: TextInputProps & { rotulo: string }) {
  return (
    <View style={s.campo}>
      <Text style={s.rotulo}>{rotulo}</Text>
      <TextInput
        placeholderTextColor={cores.texto50}
        {...props}
        style={[s.entrada, props.multiline && { minHeight: 88, textAlignVertical: 'top' }, props.style]}
      />
    </View>
  );
}

export function Chips<T extends string>({
  opcoes,
  valor,
  aoMudar,
}: {
  opcoes: { valor: T; rotulo: string }[];
  valor: T;
  aoMudar: (v: T) => void;
}) {
  return (
    <View style={s.chips}>
      {opcoes.map((o) => (
        <Pressable
          key={o.valor}
          onPress={() => aoMudar(o.valor)}
          style={({ pressed }) => [s.chip, o.valor === valor && s.chipAtivo, pressed && s.pressionado]}
        >
          <Text style={[s.chipTexto, o.valor === valor && { color: cores.texto }]}>{o.rotulo}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// Primário: acento. Secundário: superfície com borda fina, sem cor. Destrutivo: só texto vermelho.
export function Botao({
  texto,
  cor,
  secundario,
  ocupado,
  aoPressionar,
}: {
  texto: string;
  cor?: string;
  secundario?: boolean;
  ocupado?: boolean;
  aoPressionar: () => void;
}) {
  return (
    <Pressable
      disabled={ocupado}
      onPress={aoPressionar}
      style={({ pressed }) => [
        s.botao,
        secundario ? s.botaoSecundario : { backgroundColor: cor ?? cores.primaria },
        pressed && s.pressionado,
        ocupado && { opacity: 0.6 },
      ]}
    >
      {ocupado && !secundario ? (
        <ActivityIndicator color={cores.texto} />
      ) : (
        <Text style={[s.botaoTexto, secundario && { color: cor ?? cores.texto }]}>{texto}</Text>
      )}
    </Pressable>
  );
}

export function BotaoIcone({
  children,
  aoPressionar,
  contador,
  destaque,
}: {
  children: ReactNode;
  aoPressionar: () => void;
  contador?: number;
  destaque?: boolean;
}) {
  return (
    <Pressable
      onPress={aoPressionar}
      hitSlop={4}
      style={({ pressed }) => [s.botaoIcone, destaque && { backgroundColor: cores.primaria }, pressed && s.pressionado]}
    >
      {children}
      {!!contador && (
        <View style={s.contador}>
          <Text style={s.contadorTexto}>{contador > 99 ? '99+' : contador}</Text>
        </View>
      )}
    </Pressable>
  );
}

export const Acao = ({ texto, aoPressionar }: { texto: string; aoPressionar: () => void }) => (
  <Pressable onPress={aoPressionar} hitSlop={8} style={({ pressed }) => pressed && s.pressionado}>
    <Text style={s.acao}>{texto}</Text>
  </Pressable>
);

export const Vazio = ({ texto, acao, aoPressionar }: { texto: string; acao?: string; aoPressionar?: () => void }) => (
  <View style={s.vazio}>
    <Text style={s.vazioTexto}>{texto}</Text>
    {!!acao && !!aoPressionar && <Acao texto={acao} aoPressionar={aoPressionar} />}
  </View>
);
export const Carregando = () => (
  <Fundo>
    <View style={s.centro}>
      <ActivityIndicator color={cores.primaria} />
    </View>
  </Fundo>
);

export const Secao = ({ titulo, direita, children }: { titulo: string; direita?: ReactNode; children: ReactNode }) => (
  <View style={s.secao}>
    <View style={s.secaoTopo}>
      <Text style={s.rotulo}>{titulo}</Text>
      {direita}
    </View>
    <View style={s.secaoCorpo}>{children}</View>
  </View>
);
export const Linha = ({ rotulo, valor, direita, mono }: { rotulo: string; valor?: string; direita?: ReactNode; mono?: boolean }) => (
  <View style={s.linha}>
    <Text style={s.linhaRotulo}>{rotulo}</Text>
    {valor !== undefined && <Text style={[s.linhaValor, mono && s.mono]}>{valor}</Text>}
    {direita}
  </View>
);

export const s = estilos(() => ({
  tela: { flex: 1 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  conteudo: { padding: espaco.lg, gap: espaco.xl, paddingBottom: 120 },
  pressionado: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  mono: { fontVariant: ['tabular-nums'] },

  cabecalho: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: espaco.lg, paddingBottom: espaco.md, gap: espaco.md },
  titulo: { color: cores.texto, fontFamily: fonte.forte, fontSize: tamanho.lg, letterSpacing: -0.3 },
  marca: { color: cores.texto, fontFamily: fonte.marca, fontSize: 20, letterSpacing: 1 },
  subtitulo: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.sm, marginTop: espaco.xs },
  direita: { flexDirection: 'row', gap: espaco.sm, alignItems: 'center' },

  busca: {
    marginHorizontal: espaco.lg,
    marginBottom: espaco.md,
    backgroundColor: cores.superficie,
    color: cores.texto,
    borderRadius: raio.input,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espaco.lg,
    height: 48,
    fontFamily: fonte.regular,
    fontSize: tamanho.sm,
  },
  lista: { paddingHorizontal: espaco.lg, paddingBottom: 120, gap: espaco.sm },
  item: {
    backgroundColor: cores.superficie,
    borderRadius: raio.card,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espaco.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
  },
  itemTitulo: { color: cores.texto, fontFamily: fonte.forte, fontSize: tamanho.sm },
  itemSub: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, marginTop: 2 },

  campo: { gap: espaco.sm },
  rotulo: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, letterSpacing: 0.4, textTransform: 'uppercase' },
  entrada: {
    backgroundColor: cores.superficie,
    color: cores.texto,
    borderRadius: raio.input,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espaco.lg,
    paddingVertical: 14,
    fontFamily: fonte.regular,
    fontSize: tamanho.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  chip: {
    borderRadius: raio.chip,
    paddingHorizontal: espaco.md,
    height: 36,
    justifyContent: 'center',
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  chipAtivo: { borderColor: cores.primaria, backgroundColor: cores.primariaSuave },
  chipTexto: { color: cores.texto70, fontFamily: fonte.regular, fontSize: tamanho.sm },

  botao: { height: 48, borderRadius: raio.input, alignItems: 'center', justifyContent: 'center' },
  botaoSecundario: { backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.bordaForte },
  botaoTexto: { color: cores.texto, fontFamily: fonte.forte, fontSize: tamanho.sm },
  botaoIcone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: cores.superficie2,
    borderWidth: 1,
    borderColor: cores.borda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contador: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: cores.primaria,
    borderRadius: 999,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contadorTexto: { color: '#fff', fontFamily: fonte.forte, fontSize: 11, fontVariant: ['tabular-nums'] },
  acao: { color: cores.primaria, fontFamily: fonte.forte, fontSize: tamanho.sm },

  vazio: { alignItems: 'center', gap: espaco.sm, paddingVertical: espaco.xxl },
  vazioTexto: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.sm, textAlign: 'center' },

  secao: { gap: espaco.sm },
  secaoTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: espaco.xs },
  secaoCorpo: {
    backgroundColor: cores.superficie,
    borderRadius: raio.card,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espaco.lg,
  },
  linha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: espaco.lg,
    minHeight: 48,
    paddingVertical: espaco.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: cores.borda,
  },
  linhaRotulo: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.sm, flexShrink: 1 },
  linhaValor: { color: cores.texto, fontFamily: fonte.regular, fontSize: tamanho.sm, flex: 1, textAlign: 'right' },
}));
