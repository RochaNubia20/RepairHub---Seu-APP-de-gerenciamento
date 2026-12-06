// Cliente: edição dos dados e lista das ordens dele.
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { alertaErro, Botao, Campo, Carregando, s, Secao, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { statusRotulo } from '@/lib/tema';
import type { Cliente, Ordem, Pagina } from '@/lib/tipos';

export default function DetalheCliente() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [ordens, setOrdens] = useState<Ordem[]>([]);
  const [form, setForm] = useState({ nome: '', telefone: '', email: '' });
  const [salvando, setSalvando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      api<Pagina<Ordem>>('GET', `/api/v1/ordens?cliente_id=${id}&limite=100`)
        .then(({ itens: minhas }) => {
          setOrdens(minhas);
          return api<Cliente[]>('GET', `/api/v1/clientes?q=${encodeURIComponent(minhas[0]?.cliente_telefone ?? '')}`);
        })
        .then((lista) => {
          const c = lista.find((x) => String(x.id) === id) ?? null;
          setCliente(c);
          if (c) setForm({ nome: c.nome, telefone: c.telefone, email: c.email ?? '' });
        })
        .catch(alertaErro);
    }, [id]),
  );
  if (!cliente) return <Carregando />;

  const salvar = async () => {
    setSalvando(true);
    try {
      await api('PUT', `/api/v1/clientes/${id}`, form);
      router.back();
    } catch (e) {
      alertaErro(e);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Fundo>
      <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
        <Secao titulo="Dados">
          <View style={{ paddingVertical: 10, gap: 12 }}>
            <Campo rotulo="Nome" value={form.nome} onChangeText={(v) => setForm({ ...form, nome: v })} />
            <Campo
              rotulo="Telefone"
              value={form.telefone}
              keyboardType="phone-pad"
              onChangeText={(v) => setForm({ ...form, telefone: v })}
            />
            <Campo
              rotulo="E-mail"
              value={form.email}
              keyboardType="email-address"
              autoCapitalize="none"
              onChangeText={(v) => setForm({ ...form, email: v })}
            />
            <Botao texto="Salvar" ocupado={salvando} aoPressionar={salvar} />
          </View>
        </Secao>
        <Secao titulo={`Ordens (${ordens.length})`}>
          {ordens.map((o) => (
            <Pressable key={o.id} style={s.linha} onPress={() => router.push({ pathname: '/ordem/[id]', params: { id: String(o.id) } })}>
              <View style={{ flex: 1 }}>
                <Text style={[s.linhaValor, { textAlign: 'left' }]}>
                  OS #{o.id} · {o.aparelho_marca} {o.aparelho_modelo}
                </Text>
                <Text style={s.itemSub}>{o.defeito_relatado}</Text>
              </View>
              <Text style={s.linhaRotulo}>{statusRotulo[o.status]}</Text>
            </Pressable>
          ))}
        </Secao>
      </ScrollView>
    </Fundo>
  );
}
