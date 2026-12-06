// Nova ordem de serviço em uma tela: cliente (existente ou novo), aparelho, defeito e peças previstas.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SeletorPeca } from '@/components/SeletorPeca';
import { alertaErro, Botao, Campo, Chips, s, Secao, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { cores } from '@/lib/tema';
import type { Cliente, OrdemDetalhe, Peca } from '@/lib/tipos';

type ModoCliente = 'buscar' | 'novo';
interface PecaEscolhida {
  peca: Peca;
  quantidade: number;
}

export default function NovaOrdem() {
  const [modo, setModo] = useState<ModoCliente>('buscar');
  const [busca, setBusca] = useState('');
  const [resultados, setResultados] = useState<Cliente[]>([]);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [novoCliente, setNovoCliente] = useState({ nome: '', telefone: '', email: '' });
  const [aparelho, setAparelho] = useState({
    aparelho_tipo: 'celular',
    aparelho_marca: '',
    aparelho_modelo: '',
    aparelho_numero_serie: '',
  });
  const [defeito, setDefeito] = useState('');
  const [pecas, setPecas] = useState<PecaEscolhida[]>([]);
  const [seletorAberto, setSeletorAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const buscar = async (termo: string) => {
    setBusca(termo);
    setCliente(null);
    setResultados(
      termo.trim().length < 2 ? [] : await api<Cliente[]>('GET', `/api/v1/clientes?q=${encodeURIComponent(termo)}`).catch(() => []),
    );
  };
  const mudarQuantidade = (id: number, delta: number) =>
    setPecas((lista) =>
      lista.map((p) => (p.peca.id === id ? { ...p, quantidade: p.quantidade + delta } : p)).filter((p) => p.quantidade > 0),
    );

  const abrir = async () => {
    setEnviando(true);
    try {
      const ordem = await api<OrdemDetalhe>('POST', '/api/v1/ordens', {
        ...(modo === 'buscar' ? { cliente_id: cliente?.id } : { cliente: novoCliente }),
        ...aparelho,
        defeito_relatado: defeito,
        pecas: pecas.map((p) => ({ peca_id: p.peca.id, quantidade: p.quantidade })),
      });
      router.replace({ pathname: '/ordem/[id]', params: { id: String(ordem.id) } });
    } catch (e) {
      alertaErro(e, 'Não foi possível abrir a ordem');
    } finally {
      setEnviando(false);
    }
  };
  const clientePronto = modo === 'buscar' ? !!cliente : !!novoCliente.nome.trim() && !!novoCliente.telefone.trim();

  return (
    <Fundo>
      <KeyboardAvoidingView style={s.tela} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
          <Secao titulo="Cliente">
            <View style={{ paddingVertical: 10, gap: 12 }}>
              <Chips
                opcoes={[
                  { valor: 'buscar', rotulo: 'Já é cliente' },
                  { valor: 'novo', rotulo: 'Novo cliente' },
                ]}
                valor={modo}
                aoMudar={setModo}
              />
              {modo === 'buscar' ? (
                <>
                  <Campo rotulo="Buscar por nome ou telefone" value={busca} onChangeText={buscar} placeholder="Digite ao menos 2 letras" />
                  {cliente ? (
                    <View style={[s.item, { backgroundColor: cores.superficie2 }]}>
                      <Ionicons name="checkmark-circle" size={22} color="#22C55E" />
                      <View style={{ flex: 1 }}>
                        <Text style={s.itemTitulo}>{cliente.nome}</Text>
                        <Text style={s.itemSub}>{cliente.telefone}</Text>
                      </View>
                    </View>
                  ) : (
                    resultados.map((c) => (
                      <Pressable
                        key={c.id}
                        style={[s.item, { backgroundColor: cores.superficie2 }]}
                        onPress={() => {
                          setCliente(c);
                          setResultados([]);
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={s.itemTitulo}>{c.nome}</Text>
                          <Text style={s.itemSub}>{c.telefone}</Text>
                        </View>
                      </Pressable>
                    ))
                  )}
                  {!cliente && busca.trim().length >= 2 && resultados.length === 0 && (
                    <Pressable onPress={() => setModo('novo')}>
                      <Text style={s.acao}>Nenhum cliente encontrado · cadastrar novo</Text>
                    </Pressable>
                  )}
                </>
              ) : (
                <>
                  <Campo rotulo="Nome" value={novoCliente.nome} onChangeText={(v) => setNovoCliente({ ...novoCliente, nome: v })} />
                  <Campo
                    rotulo="Telefone"
                    value={novoCliente.telefone}
                    keyboardType="phone-pad"
                    onChangeText={(v) => setNovoCliente({ ...novoCliente, telefone: v })}
                  />
                  <Campo
                    rotulo="E-mail (opcional)"
                    value={novoCliente.email}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    onChangeText={(v) => setNovoCliente({ ...novoCliente, email: v })}
                  />
                </>
              )}
            </View>
          </Secao>

          <Secao titulo="Aparelho">
            <View style={{ paddingVertical: 10, gap: 12 }}>
              <Chips
                opcoes={['celular', 'notebook', 'tablet', 'outro'].map((t) => ({ valor: t, rotulo: t[0].toUpperCase() + t.slice(1) }))}
                valor={aparelho.aparelho_tipo}
                aoMudar={(v) => setAparelho({ ...aparelho, aparelho_tipo: v })}
              />
              <Campo rotulo="Marca" value={aparelho.aparelho_marca} onChangeText={(v) => setAparelho({ ...aparelho, aparelho_marca: v })} />
              <Campo
                rotulo="Modelo"
                value={aparelho.aparelho_modelo}
                onChangeText={(v) => setAparelho({ ...aparelho, aparelho_modelo: v })}
              />
              <Campo
                rotulo="Número de série (opcional)"
                value={aparelho.aparelho_numero_serie}
                autoCapitalize="characters"
                onChangeText={(v) => setAparelho({ ...aparelho, aparelho_numero_serie: v })}
              />
              <Campo rotulo="Defeito relatado" value={defeito} onChangeText={setDefeito} multiline placeholder="O que o cliente relatou" />
            </View>
          </Secao>

          <Secao
            titulo="Peças previstas"
            direita={
              <Pressable onPress={() => setSeletorAberto(true)}>
                <Text style={s.acao}>+ Adicionar</Text>
              </Pressable>
            }
          >
            {pecas.length === 0 && (
              <Text style={[s.itemSub, { paddingVertical: 12 }]}>Opcional: ficam reservadas até o reparo começar.</Text>
            )}
            {pecas.map((p) => (
              <View key={p.peca.id} style={s.linha}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.linhaValor, { textAlign: 'left' }]}>{p.peca.nome}</Text>
                  <Text style={[s.itemSub, p.peca.quantidade < p.quantidade && { color: cores.alerta }]}>
                    {p.peca.quantidade} em estoque
                  </Text>
                </View>
                <Pressable onPress={() => mudarQuantidade(p.peca.id, -1)} hitSlop={8}>
                  <Ionicons name="remove-circle-outline" size={26} color={cores.texto50} />
                </Pressable>
                <Text style={[s.linhaValor, { flex: 0, width: 24, textAlign: 'center' }]}>{p.quantidade}</Text>
                <Pressable onPress={() => mudarQuantidade(p.peca.id, 1)} hitSlop={8}>
                  <Ionicons name="add-circle-outline" size={26} color={cores.texto50} />
                </Pressable>
              </View>
            ))}
          </Secao>

          <Botao texto="Abrir ordem de serviço" ocupado={enviando} aoPressionar={abrir} />
          {!clientePronto && <Text style={[s.itemSub, { textAlign: 'center' }]}>Escolha ou cadastre o cliente para continuar.</Text>}
        </ScrollView>
        <SeletorPeca
          aberto={seletorAberto}
          aoFechar={() => setSeletorAberto(false)}
          aoEscolher={(peca) =>
            setPecas((lista) => (lista.some((p) => p.peca.id === peca.id) ? lista : [...lista, { peca, quantidade: 1 }]))
          }
        />
      </KeyboardAvoidingView>
    </Fundo>
  );
}
