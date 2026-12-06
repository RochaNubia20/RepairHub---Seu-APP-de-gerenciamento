// Modal para escolher uma peça do estoque, com busca e quantidade disponível ao lado.
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { Acao, Fundo, s, Vazio } from './ui';
import { api } from '@/lib/api';
import { cores } from '@/lib/tema';
import type { Peca } from '@/lib/tipos';

// Lista de peças do estoque com busca; mostra a quantidade disponível ao lado para o técnico
// perceber na hora se vai gerar disputa.
export function SeletorPeca({ aberto, aoFechar, aoEscolher }: { aberto: boolean; aoFechar: () => void; aoEscolher: (peca: Peca) => void }) {
  const [pecas, setPecas] = useState<Peca[]>([]);
  const [busca, setBusca] = useState('');
  useEffect(() => {
    if (aberto)
      api<Peca[]>('GET', '/api/v1/pecas')
        .then(setPecas)
        .catch(() => setPecas([]));
  }, [aberto]);
  const termo = busca.trim().toLowerCase();
  const visiveis = termo ? pecas.filter((p) => p.nome.toLowerCase().includes(termo)) : pecas;

  return (
    <Modal visible={aberto} animationType="slide" presentationStyle="pageSheet" onRequestClose={aoFechar}>
      <Fundo>
        <View style={[s.tela, { paddingTop: 20 }]}>
          <View style={[s.cabecalho, { paddingTop: 0 }]}>
            <Text style={[s.titulo, { flex: 1 }]}>Escolher peça</Text>
            <Acao texto="Fechar" aoPressionar={aoFechar} />
          </View>
          <TextInput
            style={s.busca}
            placeholder="Buscar peça"
            placeholderTextColor={cores.texto50}
            value={busca}
            onChangeText={setBusca}
            autoFocus
          />
          <FlatList
            data={visiveis}
            keyExtractor={(p) => String(p.id)}
            contentContainerStyle={s.lista}
            ListEmptyComponent={<Vazio texto="Nenhuma peça cadastrada" />}
            renderItem={({ item }) => (
              <Pressable
                style={s.item}
                onPress={() => {
                  aoEscolher(item);
                  aoFechar();
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.itemTitulo}>{item.nome}</Text>
                  <Text style={s.itemSub}>
                    {item.quantidade} em estoque{item.em_falta ? ' · em falta' : ''}
                  </Text>
                </View>
                <Text style={[s.itemSub, item.em_falta && { color: cores.alerta }]}>{item.quantidade}</Text>
              </Pressable>
            )}
          />
        </View>
      </Fundo>
    </Modal>
  );
}
