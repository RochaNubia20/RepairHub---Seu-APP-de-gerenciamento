// Aba Analytics (dono): indicadores por período (semana ou mês), série diária e situação atual.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Cabecalho, Carregando, Chips, Fundo, moeda, s, Secao } from '@/components/ui';
import { api } from '@/lib/api';
import { cores, espaco, estilos, fonte, raio, statusCor, statusRotulo, tamanho } from '@/lib/tema';
import type { Dashboard, Status } from '@/lib/tipos';

type Modo = 'semana' | 'mes';
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

// Limites do período que contém `ref`: semana de segunda a domingo, ou o mês inteiro.
function periodo(modo: Modo, ref: Date) {
  if (modo === 'mes')
    return { inicio: new Date(ref.getFullYear(), ref.getMonth(), 1), fim: new Date(ref.getFullYear(), ref.getMonth() + 1, 0) };
  const inicio = new Date(ref);
  inicio.setDate(ref.getDate() - ((ref.getDay() + 6) % 7));
  const fim = new Date(inicio);
  fim.setDate(inicio.getDate() + 6);
  return { inicio, fim };
}
const rotuloPeriodo = (modo: Modo, { inicio, fim }: { inicio: Date; fim: Date }) =>
  modo === 'mes'
    ? `${MESES[inicio.getMonth()][0].toUpperCase()}${MESES[inicio.getMonth()].slice(1)} de ${inicio.getFullYear()}`
    : `${inicio.getDate()} ${MESES[inicio.getMonth()]} – ${fim.getDate()} ${MESES[fim.getMonth()]} ${fim.getFullYear()}`;

export default function Analytics() {
  const [modo, setModo] = useState<Modo>('semana');
  const [ref, setRef] = useState(new Date());
  const [painel, setPainel] = useState<Dashboard | null>(null);
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const limites = periodo(modo, ref);

  const carregar = useCallback(() => {
    const { inicio, fim } = periodo(modo, ref);
    // As datas ficam em UTC no banco; o fuso do aparelho diz à API onde cada dia começa e termina.
    return api<Dashboard>('GET', `/api/v1/dashboard?inicio=${iso(inicio)}&fim=${iso(fim)}&fuso=${-new Date().getTimezoneOffset()}`)
      .then(setPainel)
      .catch(() => {});
  }, [modo, ref]);
  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  const mover = (passo: number) => {
    const d = new Date(ref);
    if (modo === 'mes') d.setMonth(d.getMonth() + passo);
    else d.setDate(d.getDate() + 7 * passo);
    setRef(d);
    setDiaSelecionado(null);
  };
  const hoje = iso(new Date());
  const periodoFuturo = iso(limites.fim) >= hoje;

  if (!painel)
    return (
      <Fundo>
        <Cabecalho subtitulo="Analytics" />
        <Carregando />
      </Fundo>
    );

  const serie = painel.serie ?? [];
  const maior = Math.max(1, ...serie.map((d) => d.faturamento));
  const dia = serie.find((d) => d.dia === diaSelecionado);
  const indicadores = [
    { rotulo: 'Faturamento', valor: moeda(painel.faturamento) },
    { rotulo: 'Entregues', valor: String(painel.entregues) },
    { rotulo: 'Ticket médio', valor: moeda(painel.ticket_medio) },
    { rotulo: 'Abertas no período', valor: String(painel.abertas_no_periodo) },
    { rotulo: 'Tempo médio de reparo', valor: `${painel.tempo_medio_reparo_dias.toFixed(1)} dias` },
  ];
  const statuses = Object.keys(painel.ordens_por_status) as Status[];
  const maiorStatus = Math.max(1, ...statuses.map((st) => painel.ordens_por_status[st]));

  return (
    <Fundo>
      <Cabecalho subtitulo="Analytics" />
      <ScrollView
        contentContainerStyle={s.conteudo}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            tintColor={cores.texto}
            onRefresh={async () => {
              setAtualizando(true);
              await carregar();
              setAtualizando(false);
            }}
          />
        }
      >
        <View style={e.periodo}>
          <Chips
            opcoes={[
              { valor: 'semana', rotulo: 'Semana' },
              { valor: 'mes', rotulo: 'Mês' },
            ]}
            valor={modo}
            aoMudar={(m) => {
              setModo(m);
              setDiaSelecionado(null);
            }}
          />
          <View style={e.navegacao}>
            <Pressable onPress={() => mover(-1)} hitSlop={8} style={e.seta}>
              <Ionicons name="chevron-back" size={18} color={cores.texto70} />
            </Pressable>
            <Text style={e.rotuloPeriodo}>{rotuloPeriodo(modo, limites)}</Text>
            <Pressable onPress={() => mover(1)} hitSlop={8} style={[e.seta, periodoFuturo && { opacity: 0.3 }]} disabled={periodoFuturo}>
              <Ionicons name="chevron-forward" size={18} color={cores.texto70} />
            </Pressable>
            <Pressable
              onPress={() => {
                setRef(new Date());
                setDiaSelecionado(null);
              }}
              disabled={periodoFuturo}
              style={[e.hoje, periodoFuturo && { opacity: 0.3 }]}
            >
              <Text style={e.hojeTexto}>Hoje</Text>
            </Pressable>
          </View>
        </View>

        <View style={e.grafico}>
          <Text style={e.graficoTitulo}>Faturamento por dia</Text>
          <View style={e.barras}>
            {serie.map((d, i) => {
              const ativo = d.dia === diaSelecionado;
              const mostraRotulo = modo === 'semana' || i === 0 || (i + 1) % 5 === 0;
              return (
                <Pressable key={d.dia} style={e.coluna} onPress={() => setDiaSelecionado(ativo ? null : d.dia)}>
                  <View style={e.trilho}>
                    <View
                      style={[
                        e.barra,
                        {
                          height: `${Math.max((d.faturamento / maior) * 100, d.faturamento ? 6 : 2)}%`,
                          backgroundColor: ativo ? cores.texto : d.faturamento ? cores.primaria : cores.bordaForte,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[e.eixo, ativo && { color: cores.texto }]}>
                    {mostraRotulo ? (modo === 'semana' ? DIAS[new Date(`${d.dia}T00:00:00`).getDay()] : d.dia.slice(8)) : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={e.legenda}>
            {dia
              ? `${dia.dia.slice(8)}/${dia.dia.slice(5, 7)} · ${dia.abertas} abertas · ${dia.entregues} entregues · ${moeda(dia.faturamento)}`
              : 'Toque em um dia para ver o detalhe'}
          </Text>
        </View>

        <View style={e.grade}>
          {indicadores.map((i) => (
            <View key={i.rotulo} style={e.tile}>
              <Text style={e.tileValor} numberOfLines={1} adjustsFontSizeToFit>
                {i.valor}
              </Text>
              <Text style={e.tileRotulo}>{i.rotulo}</Text>
            </View>
          ))}
        </View>

        <Secao titulo="Desempenho por técnico no período">
          {(painel.por_tecnico ?? []).map((t) => (
            <View key={t.id} style={s.linha}>
              <View style={{ flex: 1 }}>
                <Text style={[s.linhaValor, { textAlign: 'left' }]}>{t.nome}</Text>
                <Text style={s.itemSub}>
                  {t.entregues} {t.entregues === 1 ? 'ordem entregue' : 'ordens entregues'}
                </Text>
              </View>
              <Text style={[s.linhaValor, s.mono]}>{moeda(t.faturamento)}</Text>
            </View>
          ))}
        </Secao>

        <Secao titulo="Agora">
          <View style={s.linha}>
            <Text style={s.linhaRotulo}>Ordens abertas</Text>
            <Text style={[s.linhaValor, s.mono]}>{painel.ordens_abertas}</Text>
          </View>
          <View style={s.linha}>
            <Text style={s.linhaRotulo}>Peças em falta</Text>
            <Text style={[s.linhaValor, s.mono, painel.pecas_em_falta ? { color: cores.alerta } : null]}>{painel.pecas_em_falta}</Text>
          </View>
          {statuses.map((st) => (
            <View key={st} style={e.barraLinha}>
              <View style={[e.ponto, { backgroundColor: statusCor[st] }]} />
              <Text style={e.barraRotulo} numberOfLines={1}>
                {statusRotulo[st]}
              </Text>
              <View style={e.barraTrilho}>
                <View style={[e.barraStatus, { width: `${(painel.ordens_por_status[st] / maiorStatus) * 100}%` }]} />
              </View>
              <Text style={e.barraValor}>{painel.ordens_por_status[st]}</Text>
            </View>
          ))}
        </Secao>
      </ScrollView>
    </Fundo>
  );
}

const e = estilos(() => ({
  periodo: { gap: espaco.md, alignItems: 'flex-start' },
  navegacao: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, alignSelf: 'stretch' },
  hoje: {
    height: 36,
    paddingHorizontal: espaco.md,
    borderRadius: 18,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hojeTexto: { color: cores.texto70, fontFamily: fonte.forte, fontSize: tamanho.xs },
  seta: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotuloPeriodo: {
    flex: 1,
    textAlign: 'center',
    color: cores.texto,
    fontFamily: fonte.forte,
    fontSize: tamanho.md,
    fontVariant: ['tabular-nums'],
  },
  grafico: {
    backgroundColor: cores.superficie,
    borderRadius: raio.card,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espaco.lg,
    gap: espaco.md,
  },
  graficoTitulo: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, letterSpacing: 0.4, textTransform: 'uppercase' },
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 140 },
  coluna: { flex: 1, height: '100%', justifyContent: 'flex-end', gap: espaco.xs },
  trilho: { flex: 1, justifyContent: 'flex-end' },
  barra: { width: '100%', borderRadius: 3 },
  eixo: { color: cores.texto50, fontFamily: fonte.regular, fontSize: 10, textAlign: 'center', height: 12, fontVariant: ['tabular-nums'] },
  legenda: { color: cores.texto70, fontFamily: fonte.regular, fontSize: tamanho.xs, fontVariant: ['tabular-nums'] },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: cores.superficie,
    borderRadius: raio.card,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espaco.lg,
    gap: espaco.xs,
    minHeight: 88,
    justifyContent: 'flex-end',
  },
  tileValor: { color: cores.texto, fontFamily: fonte.forte, fontSize: tamanho.lg, letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
  tileRotulo: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs },
  barraLinha: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, height: 36 },
  ponto: { width: 6, height: 6, borderRadius: 3 },
  barraRotulo: { color: cores.texto70, fontFamily: fonte.regular, fontSize: tamanho.xs, width: 104 },
  barraTrilho: { flex: 1, height: 6, borderRadius: 3, backgroundColor: cores.superficie2, overflow: 'hidden' },
  barraStatus: { height: '100%', borderRadius: 3, backgroundColor: cores.primaria },
  barraValor: {
    color: cores.texto,
    fontFamily: fonte.regular,
    fontSize: tamanho.sm,
    width: 24,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
}));
