// Card da ordem no quadro: cliente, número, aparelho, tempo na faixa, responsável e avisos.
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores, espaco, estilos, fonte, raio, statusCor, statusRotulo, tamanho } from '@/lib/tema';
import type { Ordem } from '@/lib/tipos';
import { dataCurta } from './ui';

export const CARD_LARGURA = 248;

// Card da ordem: cliente e número em cima, aparelho, tempo na faixa, responsável e avisos.
export function CardOrdem({ ordem, apagado }: { ordem: Ordem; apagado?: boolean }) {
  const avisos = [
    ordem.aguardando_peca && 'Aguardando peça',
    ordem.estoque_em_disputa && 'Estoque em disputa',
    ordem.cancelamento_solicitado && 'Cancelamento solicitado',
  ].filter(Boolean) as string[];

  return (
    <View style={[s.card, apagado && { opacity: 0.25 }]}>
      <View style={s.topo}>
        <Text style={s.cliente} numberOfLines={1}>
          {ordem.cliente_nome}
        </Text>
        <Text style={s.numero}>#{String(ordem.id).padStart(4, '0')}</Text>
      </View>
      <Text style={s.aparelho} numberOfLines={1}>
        {ordem.aparelho_marca} {ordem.aparelho_modelo}
      </Text>
      <Text style={s.defeito} numberOfLines={1}>
        {ordem.defeito_relatado}
      </Text>
      <View style={s.rodape}>
        <View style={[s.ponto, { backgroundColor: statusCor[ordem.status] }]} />
        <Text style={s.meta} numberOfLines={1}>
          {statusRotulo[ordem.status]} desde {dataCurta(ordem.status_desde ?? ordem.data_abertura)}
        </Text>
      </View>
      <View style={s.rodape}>
        <Ionicons name="person-outline" size={12} color={cores.texto50} />
        <Text style={s.meta} numberOfLines={1}>
          {ordem.tecnico_nome ?? 'Sem responsável'}
        </Text>
      </View>
      {avisos.map((a) => (
        <View key={a} style={s.rodape}>
          <Ionicons name="alert-circle-outline" size={12} color={cores.alerta} />
          <Text style={[s.meta, { color: cores.alerta }]} numberOfLines={1}>
            {a}
          </Text>
        </View>
      ))}
    </View>
  );
}

const s = estilos(() => ({
  card: {
    width: CARD_LARGURA,
    backgroundColor: cores.superficie2,
    borderRadius: raio.card,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: espaco.lg,
    gap: espaco.xs,
  },
  topo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  cliente: { color: cores.texto, fontFamily: fonte.forte, fontSize: tamanho.sm, flex: 1 },
  numero: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, fontVariant: ['tabular-nums'] },
  aparelho: { color: cores.texto70, fontFamily: fonte.regular, fontSize: tamanho.sm },
  defeito: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, marginBottom: espaco.sm },
  rodape: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 18 },
  ponto: { width: 6, height: 6, borderRadius: 3, marginHorizontal: 3 },
  meta: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, flex: 1, fontVariant: ['tabular-nums'] },
}));
