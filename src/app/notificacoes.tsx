// Sino de notificações: peças em falta, cancelamentos solicitados, ordens aguardando peça e disputas por peça.
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Carregando, s, Secao, Vazio, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { cores, statusRotulo } from '@/lib/tema';
import { totalNotificacoes, type Notificacoes, type ResumoOrdem } from '@/lib/tipos';

// Seção com uma lista de ordens; some quando não há nada a mostrar.
const ListaOrdens = ({ titulo, subtitulo, ordens }: { titulo: string; subtitulo?: string; ordens?: ResumoOrdem[] }) =>
  !ordens?.length ? null : (
    <Secao titulo={titulo} direita={subtitulo ? <Text style={[s.itemSub, { color: cores.alerta }]}>{subtitulo}</Text> : undefined}>
      {ordens.map((o) => (
        <Pressable key={o.id} style={s.linha} onPress={() => router.push({ pathname: '/ordem/[id]', params: { id: String(o.id) } })}>
          <View style={{ flex: 1 }}>
            <Text style={[s.linhaValor, { textAlign: 'left' }]}>
              OS #{o.id} · {o.cliente_nome}
            </Text>
            <Text style={s.itemSub}>
              {o.aparelho_modelo} · {statusRotulo[o.status]}
            </Text>
          </View>
        </Pressable>
      ))}
    </Secao>
  );

export default function TelaNotificacoes() {
  const [dados, setDados] = useState<Notificacoes | null>(null);
  useFocusEffect(
    useCallback(() => {
      api<Notificacoes>('GET', '/api/v1/notificacoes')
        .then(setDados)
        .catch(() => {});
    }, []),
  );
  if (!dados) return <Carregando />;

  return (
    <Fundo>
      <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
        {totalNotificacoes(dados) === 0 && <Vazio texto="Nenhum aviso no momento" />}
        {dados.pecas_em_falta.length > 0 && (
          <Secao titulo="Peças em falta">
            {dados.pecas_em_falta.map((p) => (
              <Pressable key={p.id} style={s.linha} onPress={() => router.push('/pecas')}>
                <Text style={[s.linhaValor, { textAlign: 'left' }]}>{p.nome}</Text>
                <Text style={[s.linhaRotulo, { color: cores.alerta }]}>
                  {p.quantidade} de {p.estoque_minimo} mín.
                </Text>
              </Pressable>
            ))}
          </Secao>
        )}
        <ListaOrdens titulo="Cancelamentos solicitados" ordens={dados.cancelamentos_solicitados} />
        <ListaOrdens titulo="Aguardando peça" ordens={dados.ordens_aguardando_peca} />
        {(dados.disputas ?? []).map((d) => (
          <ListaOrdens
            key={d.peca.id}
            titulo={`Disputa: ${d.peca.nome}`}
            subtitulo={`${d.ordens.length} ordens pedem ${d.demanda} · há ${d.peca.quantidade}`}
            ordens={d.ordens}
          />
        ))}
      </ScrollView>
    </Fundo>
  );
}
