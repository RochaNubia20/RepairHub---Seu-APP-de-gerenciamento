// Tela de login: e-mail e senha → token JWT guardado no aparelho.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Botao, Campo, Fundo } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { cores, espaco, estilos, fonte, tamanho } from '@/lib/tema';

export default function Login() {
  const { entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    setErro('');
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
      router.replace('/');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível entrar.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Fundo>
      <KeyboardAvoidingView style={s.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.marca}>
          <View style={s.logo}>
            <Text style={s.logoTexto}>R</Text>
          </View>
          <Text style={s.nome}>RepairHub</Text>
          <Text style={s.descricao}>Gestão de assistências técnicas</Text>
        </View>
        <View style={s.form}>
          <Campo
            rotulo="E-mail"
            placeholder="voce@empresa.com"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
          />
          <Campo rotulo="Senha" placeholder="••••••••" secureTextEntry value={senha} onChangeText={setSenha} onSubmitEditing={enviar} />
          {!!erro && <Text style={s.erro}>{erro}</Text>}
          <View style={{ marginTop: espaco.sm }}>
            <Botao texto="Entrar" ocupado={enviando} aoPressionar={enviar} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Fundo>
  );
}

const s = estilos(() => ({
  tela: { flex: 1, justifyContent: 'center', padding: espaco.xl },
  marca: { alignItems: 'center', marginBottom: 48, gap: espaco.sm },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espaco.sm,
  },
  logoTexto: { color: '#fff', fontFamily: fonte.marca, fontSize: 24 },
  nome: { color: cores.texto, fontFamily: fonte.marca, fontSize: 24, letterSpacing: 1.5 },
  descricao: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.sm },
  form: { gap: espaco.lg },
  erro: { color: cores.perigo, fontFamily: fonte.regular, fontSize: tamanho.xs },
}));
