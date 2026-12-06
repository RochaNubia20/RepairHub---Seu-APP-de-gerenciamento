// Perfil do usuário logado: dados próprios, senha, tema do app e saída da conta.
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { alertaErro, avisar, Botao, Campo, Carregando, confirmar, Fundo, Linha, s, Secao } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cores, fonte, raio, tamanho, TEMAS, type NomeTema } from '@/lib/tema';
import { useTema } from '@/lib/temaAtual';
import type { Usuario } from '@/lib/tipos';

export default function Perfil() {
  const { usuario, sair, atualizarUsuario } = useAuth();
  const { tema, trocarTema } = useTema();
  const [form, setForm] = useState({
    nome: usuario?.nome ?? '',
    email: usuario?.email ?? '',
    telefone: usuario?.telefone ?? '',
    senha: '',
  });
  const [ocupado, setOcupado] = useState(false);
  if (!usuario) return <Carregando />;

  const salvar = async () => {
    setOcupado(true);
    try {
      const salvo = await api<Usuario>('PUT', '/api/v1/perfil', {
        nome: form.nome,
        email: form.email,
        telefone: form.telefone,
        ...(form.senha ? { senha: form.senha } : {}),
      });
      atualizarUsuario(salvo);
      setForm({ ...form, senha: '' });
      avisar('Perfil atualizado');
    } catch (e) {
      alertaErro(e);
    } finally {
      setOcupado(false);
    }
  };
  const deslogar = () =>
    confirmar(
      'Sair',
      'Você precisará entrar de novo com e-mail e senha.',
      async () => {
        await sair();
        router.replace('/login');
      },
      true,
    );

  return (
    <Fundo>
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
        <Secao titulo="Conta">
          <Linha rotulo="Perfil de acesso" valor={usuario.perfil === 'dono' ? 'Dono' : 'Técnico'} />
        </Secao>
        <Secao titulo="Meus dados">
          <View style={{ paddingVertical: 12, gap: 12 }}>
            <Campo rotulo="Nome" value={form.nome} onChangeText={(v) => setForm({ ...form, nome: v })} />
            <Campo
              rotulo="E-mail"
              value={form.email}
              keyboardType="email-address"
              autoCapitalize="none"
              onChangeText={(v) => setForm({ ...form, email: v })}
            />
            <Campo
              rotulo="Telefone"
              value={form.telefone}
              keyboardType="phone-pad"
              onChangeText={(v) => setForm({ ...form, telefone: v })}
            />
            <Campo
              rotulo="Nova senha (deixe em branco para manter)"
              value={form.senha}
              secureTextEntry
              onChangeText={(v) => setForm({ ...form, senha: v })}
            />
            <Botao texto="Salvar" ocupado={ocupado} aoPressionar={salvar} />
          </View>
        </Secao>
        <Secao titulo="Tema">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 12 }}>
            {(Object.keys(TEMAS) as NomeTema[]).map((nome) => {
              const t = TEMAS[nome];
              const ativo = nome === tema;
              return (
                <Pressable
                  key={nome}
                  onPress={() => trocarTema(nome)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 12,
                    height: 40,
                    borderRadius: raio.chip,
                    borderWidth: 1,
                    borderColor: ativo ? cores.primaria : cores.borda,
                    backgroundColor: ativo ? cores.primariaSuave : cores.superficie,
                  }}
                >
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      backgroundColor: t.degrade[0],
                      borderWidth: 2,
                      borderColor: t.primaria,
                    }}
                  />
                  <Text style={{ color: ativo ? cores.texto : cores.texto70, fontFamily: fonte.regular, fontSize: tamanho.sm }}>
                    {t.nome}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Secao>
        <Secao titulo="Sessão">
          <View style={{ paddingVertical: 12 }}>
            <Botao texto="Sair da conta" secundario aoPressionar={deslogar} />
          </View>
        </Secao>
        <Text style={[s.itemSub, { textAlign: 'center' }]}>RepairHub · {usuario.email}</Text>
      </ScrollView>
    </Fundo>
  );
}
