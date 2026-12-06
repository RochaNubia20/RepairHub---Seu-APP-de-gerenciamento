// Usuário (dono): cadastro (id "novo") ou edição, com perfil de acesso e ativação.
import { useCallback, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { alertaErro, Botao, Campo, Carregando, Chips, s, Secao, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cores } from '@/lib/tema';
import type { Perfil, UsuarioLista } from '@/lib/tipos';

const vazio = { nome: '', email: '', senha: '', perfil: 'tecnico' as Perfil, ativo: true };

export default function FormUsuario() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { usuario } = useAuth();
  const novo = id === 'novo';
  const euMesmo = !novo && String(usuario?.id) === id;
  const [form, setForm] = useState(novo ? vazio : null);
  const [ocupado, setOcupado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (novo) return;
      api<UsuarioLista[]>('GET', '/api/v1/usuarios')
        .then((lista) => {
          const u = lista.find((x) => String(x.id) === id);
          if (u) setForm({ nome: u.nome, email: u.email, senha: '', perfil: u.perfil, ativo: !!u.ativo });
        })
        .catch(alertaErro);
    }, [id, novo]),
  );
  if (!form) return <Carregando />;

  const salvar = async () => {
    setOcupado(true);
    try {
      const corpo = {
        nome: form.nome,
        email: form.email,
        perfil: form.perfil,
        ativo: form.ativo,
        ...(form.senha ? { senha: form.senha } : {}),
      };
      await (novo ? api('POST', '/api/v1/usuarios', corpo) : api('PUT', `/api/v1/usuarios/${id}`, corpo));
      router.back();
    } catch (e) {
      alertaErro(e);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Fundo>
      <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
        <Secao titulo={novo ? 'Novo usuário' : 'Editar usuário'}>
          <View style={{ paddingVertical: 10, gap: 12 }}>
            <Campo rotulo="Nome" value={form.nome} onChangeText={(v) => setForm({ ...form, nome: v })} />
            <Campo
              rotulo="E-mail"
              value={form.email}
              keyboardType="email-address"
              autoCapitalize="none"
              onChangeText={(v) => setForm({ ...form, email: v })}
            />
            <Campo
              rotulo={novo ? 'Senha (mínimo 8 caracteres)' : 'Nova senha (deixe em branco para manter)'}
              value={form.senha}
              secureTextEntry
              onChangeText={(v) => setForm({ ...form, senha: v })}
            />
            <Text style={s.rotulo}>Perfil</Text>
            <Chips
              opcoes={[
                { valor: 'tecnico', rotulo: 'Técnico' },
                { valor: 'dono', rotulo: 'Dono' },
              ]}
              valor={form.perfil}
              aoMudar={(v) => !euMesmo && setForm({ ...form, perfil: v })}
            />
            {!novo && (
              <View style={[s.linha, { borderBottomWidth: 0 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.linhaValor, { textAlign: 'left' }]}>Acesso ativo</Text>
                  <Text style={s.itemSub}>
                    {euMesmo ? 'Você não pode desativar o próprio acesso' : 'Desativado perde o acesso na hora, mas continua no histórico'}
                  </Text>
                </View>
                <Switch
                  value={form.ativo}
                  disabled={euMesmo}
                  onValueChange={(v) => setForm({ ...form, ativo: v })}
                  trackColor={{ true: cores.primaria }}
                />
              </View>
            )}
            <Botao texto="Salvar" ocupado={ocupado} aoPressionar={salvar} />
          </View>
        </Secao>
      </ScrollView>
    </Fundo>
  );
}
