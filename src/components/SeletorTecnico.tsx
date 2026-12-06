// Modal para o dono escolher quem assume uma ordem pendente.
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Acao, Fundo, s, Vazio } from './ui';
import { api } from '@/lib/api';
import { cores } from '@/lib/tema';
import type { UsuarioLista } from '@/lib/tipos';

// Quando o dono tira uma ordem de "recebido", escolhe quem fica responsável por ela.
export function SeletorTecnico({
  aberto,
  titulo,
  aoFechar,
  aoEscolher,
}: {
  aberto: boolean;
  titulo: string;
  aoFechar: () => void;
  aoEscolher: (usuario: UsuarioLista) => void;
}) {
  const [usuarios, setUsuarios] = useState<UsuarioLista[]>([]);
  useEffect(() => {
    if (aberto)
      api<UsuarioLista[]>('GET', '/api/v1/usuarios')
        .then((lista) => setUsuarios(lista.filter((u) => u.ativo)))
        .catch(() => setUsuarios([]));
  }, [aberto]);

  return (
    <Modal visible={aberto} animationType="slide" presentationStyle="pageSheet" onRequestClose={aoFechar}>
      <Fundo>
        <View style={[s.tela, { paddingTop: 20 }]}>
          <View style={[s.cabecalho, { paddingTop: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.subtitulo}>Quem fica responsável?</Text>
              <Text style={s.titulo}>{titulo}</Text>
            </View>
            <Acao texto="Cancelar" aoPressionar={aoFechar} />
          </View>
          <FlatList
            data={usuarios}
            keyExtractor={(u) => String(u.id)}
            contentContainerStyle={s.lista}
            ListEmptyComponent={<Vazio texto="Nenhum usuário ativo" />}
            renderItem={({ item }) => (
              <Pressable
                style={s.item}
                onPress={() => {
                  aoEscolher(item);
                  aoFechar();
                }}
              >
                <Ionicons name={item.perfil === 'dono' ? 'person-circle-outline' : 'construct-outline'} size={24} color={cores.texto50} />
                <View style={{ flex: 1 }}>
                  <Text style={s.itemTitulo}>{item.nome}</Text>
                  <Text style={s.itemSub}>{item.perfil === 'dono' ? 'Dono' : 'Técnico'}</Text>
                </View>
              </Pressable>
            )}
          />
        </View>
      </Fundo>
    </Modal>
  );
}
