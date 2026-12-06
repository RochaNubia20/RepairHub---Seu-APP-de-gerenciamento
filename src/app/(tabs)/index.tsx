// Aba Quadro: carrega a primeira página de cada faixa e o contador do sino e exibe o Kanban.
// As demais páginas de uma faixa chegam quando a lista dela é rolada até o fim.
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { Quadro, STATUS_DO_QUADRO } from '@/components/Quadro';
import { BotaoIcone, Cabecalho, Carregando, s, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cores } from '@/lib/tema';
import { ENCERRADOS, totalNotificacoes, type Notificacoes, type Ordem, type Pagina, type Status } from '@/lib/tipos';

const POR_FAIXA = 20;
type Faixas = Record<Status, Pagina<Ordem>>;
const buscarFaixa = (status: Status, pagina = 1) =>
  api<Pagina<Ordem>>('GET', `/api/v1/ordens?status=${status}&limite=${POR_FAIXA}&pagina=${pagina}`);

export default function Inicio() {
  const { usuario } = useAuth();
  const [faixas, setFaixas] = useState<Faixas | null>(null);
  const [avisos, setAvisos] = useState(0);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    try {
      const [notificacoes, ...paginas] = await Promise.all([
        api<Notificacoes>('GET', '/api/v1/notificacoes'),
        ...STATUS_DO_QUADRO.map((st) => buscarFaixa(st)),
      ]);
      setFaixas(Object.fromEntries(STATUS_DO_QUADRO.map((st, i) => [st, paginas[i]])) as Faixas);
      setAvisos(totalNotificacoes(notificacoes));
      setErro('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao carregar.');
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  if (!usuario) return null;
  const carregarMais = async (status: Status) => {
    if (!faixas) return;
    const proxima = await buscarFaixa(status, Math.floor(faixas[status].itens.length / POR_FAIXA) + 1).catch(() => null);
    if (!proxima) return;
    setFaixas((atual) => {
      if (!atual) return atual;
      const vistos = new Set(atual[status].itens.map((o) => o.id));
      return { ...atual, [status]: { ...proxima, itens: [...atual[status].itens, ...proxima.itens.filter((o) => !vistos.has(o.id))] } };
    });
  };
  const moverOrdem = async (ordem: Ordem, status: Status, tecnicoId?: number) => {
    if (tecnicoId !== undefined) await api('PUT', `/api/v1/ordens/${ordem.id}`, { tecnico_id: tecnicoId });
    await api('PATCH', `/api/v1/ordens/${ordem.id}/status`, { status });
    await carregar();
  };

  return (
    <Fundo>
      <View style={s.tela}>
        <Cabecalho
          subtitulo={
            faixas
              ? `${STATUS_DO_QUADRO.filter((st) => !ENCERRADOS.includes(st)).reduce((n, st) => n + faixas[st].total, 0)} em andamento`
              : undefined
          }
          direita={
            <>
              <BotaoIcone aoPressionar={() => router.push('/perfil')}>
                <Ionicons name="person-outline" size={20} color={cores.texto70} />
              </BotaoIcone>
              <BotaoIcone aoPressionar={() => router.push('/notificacoes')} contador={avisos}>
                <Ionicons name="notifications-outline" size={20} color={cores.texto70} />
              </BotaoIcone>
              <BotaoIcone destaque aoPressionar={() => router.push('/ordem/nova')}>
                <Ionicons name="add" size={22} color="#fff" />
              </BotaoIcone>
            </>
          }
        />
        {!!erro && (
          <Text style={{ color: cores.alerta, paddingHorizontal: 16, paddingBottom: 8, fontSize: 12 }}>
            {erro} — verifique se a API está no ar.
          </Text>
        )}
        {faixas === null ? (
          <Carregando />
        ) : (
          <Quadro
            faixas={faixas}
            aoCarregarMais={carregarMais}
            usuario={usuario}
            aoMover={moverOrdem}
            aoAtualizar={carregar}
            aoAbrir={(ordem) => router.push({ pathname: '/ordem/[id]', params: { id: String(ordem.id) } })}
          />
        )}
      </View>
    </Fundo>
  );
}
