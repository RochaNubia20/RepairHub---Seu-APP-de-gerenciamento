// Aba Equipe (dono): usuários do sistema, com cadastro, edição e desativação.
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { BotaoIcone, Cabecalho, s, Vazio, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { cores } from '@/lib/tema';
import type { UsuarioLista } from '@/lib/tipos';

export default function Equipe() {
  const [usuarios, setUsuarios] = useState<UsuarioLista[]>([]);
  useFocusEffect(
    useCallback(() => {
      api<UsuarioLista[]>('GET', '/api/v1/usuarios')
        .then(setUsuarios)
        .catch(() => {});
    }, []),
  );

  return (
    <Fundo>
      <View style={s.tela}>
        <Cabecalho
          subtitulo="Equipe · donos e técnicos"
          direita={
            <BotaoIcone destaque aoPressionar={() => router.push({ pathname: '/usuario/[id]', params: { id: 'novo' } })}>
              <Ionicons name="add" size={22} color="#fff" />
            </BotaoIcone>
          }
        />
        <FlatList
          data={usuarios}
          keyExtractor={(u) => String(u.id)}
          contentContainerStyle={s.lista}
          ListEmptyComponent={<Vazio texto="Nenhum usuário" />}
          renderItem={({ item }) => (
            <Pressable
              style={[s.item, !item.ativo && { opacity: 0.5 }]}
              onPress={() => router.push({ pathname: '/usuario/[id]', params: { id: String(item.id) } })}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.itemTitulo}>{item.nome}</Text>
                <Text style={s.itemSub}>
                  {item.email} · {item.perfil === 'dono' ? 'Dono' : 'Técnico'}
                  {item.ativo ? '' : ' · desativado'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={cores.texto50} />
            </Pressable>
          )}
        />
      </View>
    </Fundo>
  );
}
