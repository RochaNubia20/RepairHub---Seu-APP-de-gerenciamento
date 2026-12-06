/**
 * Quadro Kanban: uma faixa horizontal por status. Segurar um card o suspende; ele só se move na
 * vertical, entre faixas, e o quadro rola sozinho perto das bordas. Ao soltar, a faixa sob o dedo
 * precisa ser um destino válido pela máquina de estados (próximo status, ou "cancelado" para o dono).
 */
import { useRef, useState } from 'react';
import { RefreshControl, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedRef,
  useAnimatedStyle,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
  scrollTo,
} from 'react-native-reanimated';
import { CardOrdem } from './CardOrdem';
import { Faixa, type FaixaDef } from './Faixa';
import { SeletorTecnico } from './SeletorTecnico';
import { alertaErro, confirmar } from './ui';
import { cores, espaco, estilos, statusCor, statusRotulo } from '@/lib/tema';
import { destinosValidos, podeOperar, type Ordem, type Pagina, type Status, type Usuario, type UsuarioLista } from '@/lib/tipos';

export interface InicioArraste {
  ordem: Ordem;
  x: number;
  y: number;
  largura: number;
  altura: number;
  dedoY: number;
}

// Uma faixa por status, na ordem do fluxo. Ordens recebidas nascem sem responsável;
// quem as move para "em análise" as assume. A ordem dos cartões dentro da faixa vem da API:
// nas etapas abertas, quem entrou antes vem primeiro e quem aguarda peça vai para o fim;
// nas encerradas, as mais recentes primeiro.
export const STATUS_DO_QUADRO: Status[] = [
  'recebido',
  'em_analise',
  'aguardando_aprovacao',
  'em_reparo',
  'pronto',
  'entregue',
  'cancelado',
];
const FAIXAS: FaixaDef[] = STATUS_DO_QUADRO.map((st) => ({ chave: st, rotulo: statusRotulo[st], cor: statusCor[st] }));
const statusDaFaixa = (chave: string) => chave as Status;

const ZONA_ROLAGEM = 90; // distância da borda em que a tela começa a rolar sozinha
const VELOCIDADE = 14; // pixels por quadro

interface Props {
  faixas: Record<Status, Pagina<Ordem>>; // o que já foi carregado de cada faixa
  aoCarregarMais: (status: Status) => void;
  usuario: Usuario;
  aoMover: (ordem: Ordem, status: Status, tecnicoId?: number) => Promise<void>;
  aoAtualizar: () => Promise<void>;
  aoAbrir: (ordem: Ordem) => void;
}

export function Quadro({ faixas, aoCarregarMais, usuario, aoMover, aoAtualizar, aoAbrir }: Props) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useScrollOffset(scrollRef);
  const [atualizando, setAtualizando] = useState(false);
  const [buscaAberta, setBuscaAberta] = useState<string | null>(null);
  const buscaLayout = useRef<{ y: number; altura: number } | null>(null); // posição da caixa de busca aberta, na tela
  const fecharBusca = () => setBuscaAberta(null);
  const [arraste, setArraste] = useState<InicioArraste | null>(null);
  const [escolhendoTecnico, setEscolhendoTecnico] = useState<{ ordem: Ordem; status: Status } | null>(null);

  // Geometria para o arraste: onde o quadro está na tela e onde cada faixa está dentro do conteúdo rolável.
  const quadroRef = useRef<View>(null);
  const quadroTopo = useRef(0);
  const quadroAltura = useRef(0);
  const faixasLayout = useRef<Record<string, { y: number; altura: number }>>({});
  const deslocamentoDedo = useRef(0);
  const flutuanteY = useSharedValue(0);
  const direcaoRolagem = useSharedValue(0);

  // Rola sozinho enquanto o card suspenso está perto da borda superior ou inferior do quadro.
  const rolagemAutomatica = useFrameCallback(() => {
    const direcao = direcaoRolagem.get();
    if (direcao !== 0) scrollTo(scrollRef, 0, scrollY.get() + direcao * VELOCIDADE, false);
  }, false);

  const destinos = (ordem: Ordem) => destinosValidos(ordem.status, usuario.perfil);
  const faixaAceitaOrdem = (faixa: FaixaDef, ordem: Ordem) => destinos(ordem).includes(statusDaFaixa(faixa.chave));

  const aoSegurar = (inicio: InicioArraste) => {
    if (!podeOperar(inicio.ordem, usuario) || destinos(inicio.ordem).length === 0) return;
    deslocamentoDedo.current = inicio.dedoY - inicio.y;
    flutuanteY.set(inicio.y - quadroTopo.current);
    setBuscaAberta(null);
    setArraste(inicio);
    rolagemAutomatica.setActive(true);
  };

  const aoArrastar = (absoluteY: number) => {
    if (!arraste) return;
    flutuanteY.set(absoluteY - deslocamentoDedo.current - quadroTopo.current);
    const relativo = absoluteY - quadroTopo.current;
    direcaoRolagem.set(relativo < ZONA_ROLAGEM ? -1 : relativo > quadroAltura.current - ZONA_ROLAGEM ? 1 : 0);
  };

  const aoSoltar = async (absoluteY: number) => {
    if (!arraste) return;
    rolagemAutomatica.setActive(false);
    direcaoRolagem.set(0);
    const atual = arraste;
    setArraste(null);

    const yConteudo = absoluteY - quadroTopo.current + scrollY.get();
    const chave = Object.entries(faixasLayout.current).find(([, l]) => yConteudo >= l.y && yConteudo <= l.y + l.altura)?.[0];
    const faixa = FAIXAS.find((f) => f.chave === chave);
    if (!faixa || !faixaAceitaOrdem(faixa, atual.ordem)) return;
    const status = statusDaFaixa(faixa.chave);

    const mover = () => aoMover(atual.ordem, status).catch((e) => alertaErro(e, 'Não foi possível mover'));
    if (status === 'cancelado') {
      confirmar(
        'Cancelar ordem',
        `Cancelar a OS #${atual.ordem.id} de ${atual.ordem.cliente_nome}? As peças baixadas voltam ao estoque.`,
        mover,
        true,
      );
    } else if (atual.ordem.tecnico_id === null && usuario.perfil === 'dono') {
      setEscolhendoTecnico({ ordem: atual.ordem, status }); // o dono escolhe quem assume; o técnico assume sozinho
    } else {
      await mover();
    }
  };
  const estiloFlutuante = useAnimatedStyle(() => ({ transform: [{ translateY: flutuanteY.get() }, { scale: 1.04 }] }));

  const atualizar = async () => {
    setAtualizando(true);
    await aoAtualizar();
    setAtualizando(false);
  };

  return (
    <View
      ref={quadroRef}
      style={s.quadro}
      // Toque fora da caixa de busca a fecha (o toque segue normalmente para quem estava embaixo).
      onStartShouldSetResponderCapture={(e) => {
        const caixa = buscaLayout.current;
        const y = e.nativeEvent.pageY;
        if (buscaAberta && (!caixa || y < caixa.y || y > caixa.y + caixa.altura)) fecharBusca();
        return false;
      }}
      onLayout={(e: LayoutChangeEvent) => {
        quadroAltura.current = e.nativeEvent.layout.height;
        quadroRef.current?.measureInWindow((_x, y) => {
          quadroTopo.current = y;
        });
      }}
    >
      <Animated.ScrollView
        ref={scrollRef}
        scrollEnabled={!arraste}
        scrollEventThrottle={16}
        contentContainerStyle={s.conteudo}
        onScroll={buscaAberta ? fecharBusca : undefined}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.texto} />}
      >
        {FAIXAS.map((faixa) => (
          <View
            key={faixa.chave}
            onLayout={(e) => {
              faixasLayout.current[faixa.chave] = { y: e.nativeEvent.layout.y, altura: e.nativeEvent.layout.height };
            }}
          >
            <Faixa
              faixa={faixa}
              ordens={faixas[statusDaFaixa(faixa.chave)].itens}
              total={faixas[statusDaFaixa(faixa.chave)].total}
              aoFim={() => aoCarregarMais(statusDaFaixa(faixa.chave))}
              alvo={!!arraste && faixaAceitaOrdem(faixa, arraste.ordem)}
              arrastandoId={arraste?.ordem.id ?? null}
              buscaAberta={buscaAberta === faixa.chave}
              aoAbrirBusca={() => setBuscaAberta(faixa.chave)}
              aoMedirBusca={(layout) => {
                buscaLayout.current = layout;
              }}
              aoRolar={fecharBusca}
              aoAbrir={aoAbrir}
              aoSegurar={aoSegurar}
              aoArrastar={aoArrastar}
              aoSoltar={aoSoltar}
            />
          </View>
        ))}
      </Animated.ScrollView>
      <SeletorTecnico
        aberto={!!escolhendoTecnico}
        titulo={escolhendoTecnico ? `OS #${escolhendoTecnico.ordem.id} · ${escolhendoTecnico.ordem.cliente_nome}` : ''}
        aoFechar={() => setEscolhendoTecnico(null)}
        aoEscolher={(tecnico: UsuarioLista) =>
          escolhendoTecnico &&
          aoMover(escolhendoTecnico.ordem, escolhendoTecnico.status, tecnico.id).catch((e) => alertaErro(e, 'Não foi possível mover'))
        }
      />
      {arraste && (
        <Animated.View pointerEvents="none" style={[s.flutuante, { left: arraste.x, width: arraste.largura }, estiloFlutuante]}>
          <CardOrdem ordem={arraste.ordem} />
        </Animated.View>
      )}
    </View>
  );
}

const s = estilos(() => ({
  quadro: { flex: 1 },
  conteudo: { paddingVertical: espaco.xs, paddingBottom: 120, gap: espaco.xs },
  flutuante: { position: 'absolute', top: 0, boxShadow: '0 12px 24px rgba(10,14,20,0.6), 0 0 0 1px rgba(59,130,246,0.35)' },
}));
