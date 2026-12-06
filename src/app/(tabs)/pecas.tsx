// Aba Peças: estoque com destaque do que está em falta; só o dono cadastra e edita.
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { BotaoIcone, Cabecalho, moeda, s, Vazio, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cores } from '@/lib/tema';
import type { Peca } from '@/lib/tipos';

export default function Pecas() {
  const { usuario } = useAuth();
  const dono = usuario?.perfil === 'dono';
  const [pecas, setPecas] = useState<Peca[]>([]);
  useFocusEffect(
    useCallback(() => {
      api<Peca[]>('GET', '/api/v1/pecas')
        .then(setPecas)
        .catch(() => {});
    }, []),
  );
  const emFalta = pecas.filter((p) => p.em_falta).length;

  return (
    <Fundo>
      <View style={s.tela}>
        <Cabecalho
          subtitulo={emFalta ? `Estoque · ${emFalta} em falta` : 'Estoque · tudo acima do mínimo'}
          direita={
            dono && (
              <BotaoIcone destaque aoPressionar={() => router.push({ pathname: '/peca/[id]', params: { id: 'nova' } })}>
                <Ionicons name="add" size={22} color="#fff" />
              </BotaoIcone>
            )
          }
        />
        <FlatList
          data={pecas}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={s.lista}
          ListEmptyComponent={
            <Vazio
              texto="Nenhuma peça cadastrada"
              acao={dono ? 'Cadastrar peça' : undefined}
              aoPressionar={() => router.push({ pathname: '/peca/[id]', params: { id: 'nova' } })}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={s.item}
              disabled={!dono}
              onPress={() => router.push({ pathname: '/peca/[id]', params: { id: String(item.id) } })}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.itemTitulo}>{item.nome}</Text>
                <Text style={s.itemSub}>
                  Mínimo {item.estoque_minimo} · custo {moeda(item.preco_custo)} · venda {moeda(item.preco_venda)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[s.itemTitulo, item.em_falta && { color: cores.alerta }]}>{item.quantidade}</Text>
                {item.em_falta && <Text style={[s.itemSub, { color: cores.alerta }]}>em falta</Text>}
              </View>
              {dono && <Ionicons name="chevron-forward" size={16} color={cores.texto50} />}
            </Pressable>
          )}
        />
      </View>
    </Fundo>
  );
}
