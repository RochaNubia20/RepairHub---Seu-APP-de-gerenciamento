// Aba Clientes: busca por nome ou telefone; o cadastro acontece ao abrir uma ordem.
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { Cabecalho, s, Vazio, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { cores } from '@/lib/tema';
import type { Cliente } from '@/lib/tipos';

export default function Clientes() {
  const [busca, setBusca] = useState('');
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const carregar = useCallback(
    (q: string) =>
      api<Cliente[]>('GET', `/api/v1/clientes?q=${encodeURIComponent(q)}`)
        .then(setClientes)
        .catch(() => {}),
    [],
  );
  useFocusEffect(
    useCallback(() => {
      carregar(busca);
    }, [carregar, busca]),
  );

  return (
    <Fundo>
      <View style={s.tela}>
        <Cabecalho subtitulo="Clientes · cadastrados ao abrir uma ordem" />
        <TextInput
          style={s.busca}
          placeholder="Nome ou telefone"
          placeholderTextColor={cores.texto50}
          value={busca}
          onChangeText={(t) => {
            setBusca(t);
            carregar(t);
          }}
        />
        <FlatList
          data={clientes}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={s.lista}
          ListEmptyComponent={
            <Vazio
              texto={busca ? 'Nenhum cliente com esse nome ou telefone' : 'Clientes aparecem aqui ao abrir a primeira ordem'}
              acao={busca ? undefined : 'Abrir ordem'}
              aoPressionar={() => router.push('/ordem/nova')}
            />
          }
          renderItem={({ item }) => (
            <Pressable style={s.item} onPress={() => router.push({ pathname: '/cliente/[id]', params: { id: String(item.id) } })}>
              <View style={{ flex: 1 }}>
                <Text style={s.itemTitulo}>{item.nome}</Text>
                <Text style={s.itemSub}>
                  {item.telefone}
                  {item.email ? ` · ${item.email}` : ''}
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
