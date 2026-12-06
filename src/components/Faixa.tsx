/**
 * Uma faixa do quadro: título com contagem, busca (segurar o título abre; rolar fecha) e a lista
 * horizontal de cards. O gesto de segurar/arrastar é capturado aqui e entregue ao Quadro.
 */
import { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { measure, runOnJS, useAnimatedRef, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { CardOrdem } from './CardOrdem';
import type { InicioArraste } from './Quadro';
import { cores, espaco, estilos, fonte, raio, tamanho, TEMAS } from '@/lib/tema';
import { useTema } from '@/lib/temaAtual';
import type { Ordem } from '@/lib/tipos';

export interface FaixaDef {
  chave: string;
  rotulo: string;
  cor: string;
}

interface Props {
  faixa: FaixaDef;
  ordens: Ordem[]; // cartões já carregados, na ordem em que a API os devolve
  total: number; // ordens na etapa, incluindo as que ainda não foram carregadas
  aoFim: () => void; // a lista chegou ao fim: hora de carregar a próxima página
  alvo: boolean; // faixa aceita o card que está sendo arrastado
  arrastandoId: number | null; // card suspenso (fica apagado na faixa)
  buscaAberta: boolean;
  aoAbrirBusca: () => void;
  aoMedirBusca: (layout: { y: number; altura: number } | null) => void;
  aoRolar: () => void;
  aoAbrir: (ordem: Ordem) => void;
  aoSegurar: (inicio: InicioArraste) => void;
  aoArrastar: (absoluteY: number) => void;
  aoSoltar: (absoluteY: number) => void;
}

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function Faixa({
  faixa,
  ordens,
  total,
  aoFim,
  alvo,
  arrastandoId,
  buscaAberta,
  aoAbrirBusca,
  aoMedirBusca,
  aoRolar,
  aoAbrir,
  aoSegurar,
  aoArrastar,
  aoSoltar,
}: Props) {
  const { tema } = useTema();
  const paleta = TEMAS[tema];
  const [busca, setBusca] = useState('');
  const termo = normalizar(busca.trim());
  const visiveis = termo ? ordens.filter((o) => normalizar(o.cliente_nome).includes(termo) || o.cliente_telefone.includes(termo)) : ordens;

  const estiloAlvo = useAnimatedStyle(() => ({
    backgroundColor: withTiming(alvo ? paleta.primariaSuave : 'transparent', { duration: 150 }),
    borderColor: withTiming(alvo ? paleta.primaria : 'transparent', { duration: 150 }),
  }));

  return (
    <Animated.View style={[s.faixa, estiloAlvo]}>
      <Pressable onLongPress={aoAbrirBusca} delayLongPress={350} style={s.cabecalho}>
        <View style={[s.ponto, { backgroundColor: faixa.cor }]} />
        <Text style={s.rotulo}>{faixa.rotulo}</Text>
        <Text style={s.contagem}>{total}</Text>
      </Pressable>
      {buscaAberta && (
        <View onLayout={(e) => e.target.measureInWindow?.((_x, y, _w, h) => aoMedirBusca({ y, altura: h }))} style={s.buscaCaixa}>
          <TextInput
            style={s.busca}
            autoFocus
            placeholder="Nome ou telefone do cliente"
            placeholderTextColor={cores.texto50}
            value={busca}
            onChangeText={setBusca}
          />
        </View>
      )}
      {!buscaAberta && termo !== '' && (
        <Pressable onPress={() => setBusca('')}>
          <Text style={s.filtroAtivo}>Filtro “{busca}” · limpar</Text>
        </Pressable>
      )}
      <FlatList
        horizontal
        data={visiveis}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={s.lista}
        showsHorizontalScrollIndicator={false}
        onScroll={buscaAberta ? aoRolar : undefined}
        scrollEventThrottle={100}
        onEndReached={ordens.length < total ? aoFim : undefined}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={<Text style={s.vazio}>{termo ? 'Nenhuma ordem encontrada' : 'Nenhuma ordem nesta etapa'}</Text>}
        renderItem={({ item }) => (
          <CardArrastavel
            ordem={item}
            apagado={item.id === arrastandoId}
            aoAbrir={aoAbrir}
            aoSegurar={aoSegurar}
            aoArrastar={aoArrastar}
            aoSoltar={aoSoltar}
          />
        )}
      />
    </Animated.View>
  );
}

// Segurar suspende o card; o movimento vai para o Quadro, que desenha a cópia flutuante.
function CardArrastavel({
  ordem,
  apagado,
  aoAbrir,
  aoSegurar,
  aoArrastar,
  aoSoltar,
}: {
  ordem: Ordem;
  apagado: boolean;
  aoAbrir: (o: Ordem) => void;
  aoSegurar: (i: InicioArraste) => void;
  aoArrastar: (y: number) => void;
  aoSoltar: (y: number) => void;
}) {
  const ref = useAnimatedRef<Animated.View>();

  const toque = Gesture.Tap().onEnd(() => runOnJS(aoAbrir)(ordem));
  const arraste = Gesture.Pan()
    .activateAfterLongPress(300)
    // A medição acontece no início do gesto (fora da renderização): a regra de refs não se aplica aqui.
    // eslint-disable-next-line react-hooks/refs
    .onStart((e) => {
      const m = measure(ref);
      if (m) runOnJS(aoSegurar)({ ordem, x: m.pageX, y: m.pageY, largura: m.width, altura: m.height, dedoY: e.absoluteY });
    })
    .onUpdate((e) => runOnJS(aoArrastar)(e.absoluteY))
    .onFinalize((e) => runOnJS(aoSoltar)(e.absoluteY));

  return (
    <GestureDetector gesture={Gesture.Exclusive(arraste, toque)}>
      <Animated.View ref={ref} collapsable={false}>
        <CardOrdem ordem={ordem} apagado={apagado} />
      </Animated.View>
    </GestureDetector>
  );
}

const s = estilos(() => ({
  faixa: { paddingVertical: espaco.sm, borderRadius: raio.card, borderWidth: 1, marginHorizontal: espaco.sm },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingHorizontal: espaco.md, height: 40 },
  ponto: { width: 6, height: 6, borderRadius: 3 },
  rotulo: { color: cores.texto, fontFamily: fonte.forte, fontSize: tamanho.md, letterSpacing: -0.2 },
  contagem: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.sm, fontVariant: ['tabular-nums'] },
  buscaCaixa: { marginHorizontal: espaco.md, marginBottom: espaco.sm },
  busca: {
    backgroundColor: cores.superficie,
    color: cores.texto,
    borderRadius: raio.input,
    borderWidth: 1,
    borderColor: cores.primaria,
    paddingHorizontal: espaco.lg,
    height: 44,
    fontFamily: fonte.regular,
    fontSize: tamanho.sm,
  },
  filtroAtivo: {
    color: cores.primaria,
    fontFamily: fonte.forte,
    fontSize: tamanho.xs,
    paddingHorizontal: espaco.md,
    paddingBottom: espaco.sm,
  },
  lista: { paddingHorizontal: espaco.md, gap: espaco.sm, paddingVertical: espaco.xs },
  vazio: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, paddingVertical: espaco.lg },
}));
