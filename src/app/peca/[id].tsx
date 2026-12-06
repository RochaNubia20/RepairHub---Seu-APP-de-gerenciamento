// Peça do estoque: formulário de cadastro (id "nova") ou edição, com exclusão quando nunca foi usada.
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { alertaErro, Botao, Campo, Carregando, confirmar, s, Secao, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { cores } from '@/lib/tema';
import type { Peca } from '@/lib/tipos';

const vazio = { nome: '', quantidade: '0', estoque_minimo: '1', preco_custo: '0', preco_venda: '0' };

export default function FormPeca() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const nova = id === 'nova';
  const [form, setForm] = useState(nova ? vazio : null);
  const [ocupado, setOcupado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (nova) return;
      api<Peca[]>('GET', '/api/v1/pecas')
        .then((lista) => {
          const p = lista.find((x) => String(x.id) === id);
          if (p)
            setForm({
              nome: p.nome,
              quantidade: String(p.quantidade),
              estoque_minimo: String(p.estoque_minimo),
              preco_custo: String(p.preco_custo),
              preco_venda: String(p.preco_venda),
            });
        })
        .catch(alertaErro);
    }, [id, nova]),
  );
  if (!form) return <Carregando />;

  const numero = (v: string) => Number(v.replace(',', '.'));
  const salvar = async () => {
    setOcupado(true);
    try {
      const corpo = {
        nome: form.nome,
        quantidade: numero(form.quantidade),
        estoque_minimo: numero(form.estoque_minimo),
        preco_custo: numero(form.preco_custo),
        preco_venda: numero(form.preco_venda),
      };
      await (nova ? api('POST', '/api/v1/pecas', corpo) : api('PUT', `/api/v1/pecas/${id}`, corpo));
      router.back();
    } catch (e) {
      alertaErro(e);
    } finally {
      setOcupado(false);
    }
  };
  const excluir = () =>
    confirmar(
      'Excluir peça',
      'Só é possível se ela nunca foi usada em uma ordem.',
      async () => {
        try {
          await api('DELETE', `/api/v1/pecas/${id}`);
          router.back();
        } catch (e) {
          alertaErro(e);
        }
      },
      true,
    );
  const campo = (chave: keyof typeof vazio, rotulo: string, numerico = true) => (
    <Campo
      rotulo={rotulo}
      value={form[chave]}
      keyboardType={numerico ? 'decimal-pad' : 'default'}
      onChangeText={(v) => setForm({ ...form, [chave]: v })}
    />
  );

  return (
    <Fundo>
      <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
        <Secao titulo={nova ? 'Nova peça' : 'Editar peça'}>
          <View style={{ paddingVertical: 10, gap: 12 }}>
            {campo('nome', 'Nome', false)}
            {campo('quantidade', 'Quantidade em estoque')}
            {campo('estoque_minimo', 'Mínimo para aviso (notifica quando chegar a este número)')}
            {campo('preco_custo', 'Preço de custo (R$)')}
            {campo('preco_venda', 'Preço de venda (R$)')}
            <Botao texto="Salvar" ocupado={ocupado} aoPressionar={salvar} />
            {!nova && <Botao texto="Excluir peça" cor={cores.perigo} secundario aoPressionar={excluir} />}
          </View>
        </Secao>
      </ScrollView>
    </Fundo>
  );
}
