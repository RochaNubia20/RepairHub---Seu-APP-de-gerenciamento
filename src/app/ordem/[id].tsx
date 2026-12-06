// Detalhe da ordem: dados, avisos, peças, histórico e as ações permitidas ao perfil (avançar, cancelar, solicitar).
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SeletorPeca } from '@/components/SeletorPeca';
import { SeletorTecnico } from '@/components/SeletorTecnico';
import { alertaErro, Botao, Campo, Carregando, confirmar as confirmarDialogo, data, Linha, moeda, s, Secao, Fundo } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cores, espaco, estilos, fonte, raio, statusCor, statusRotulo, tamanho } from '@/lib/tema';
import { ACEITA_PECAS, CANCELAVEIS, ENCERRADOS, podeOperar, PROXIMO, type OrdemDetalhe } from '@/lib/tipos';

const numeroOS = (id: number) => `#${String(id).padStart(4, '0')}`;

export default function DetalheOrdem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { usuario } = useAuth();
  const [ordem, setOrdem] = useState<OrdemDetalhe | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState(false);
  const [edicao, setEdicao] = useState({ diagnostico: '', valor_orcado: '', valor_final: '' });
  const [seletorAberto, setSeletorAberto] = useState(false);
  const [escolhendoTecnico, setEscolhendoTecnico] = useState(false);

  const carregar = useCallback(() => api<OrdemDetalhe>('GET', `/api/v1/ordens/${id}`).then(setOrdem), [id]);
  useFocusEffect(
    useCallback(() => {
      carregar().catch(alertaErro);
    }, [carregar]),
  );
  if (!ordem || !usuario) return <Carregando />;

  const executar = async (acao: () => Promise<unknown>) => {
    setOcupado(true);
    try {
      await acao();
      await carregar();
    } catch (e) {
      alertaErro(e);
    } finally {
      setOcupado(false);
    }
  };
  const confirmar = (titulo: string, mensagem: string, acao: () => Promise<unknown>, destrutivo = false) =>
    confirmarDialogo(titulo, mensagem, () => executar(acao), destrutivo);
  const chamar = (metodo: string, rota: string, corpo?: unknown) => () => api(metodo, `/api/v1/ordens/${ordem.id}${rota}`, corpo);

  const dono = usuario.perfil === 'dono';
  const responsavel = podeOperar(ordem, usuario);
  const encerrada = ENCERRADOS.includes(ordem.status);
  const podeEditar = responsavel && !encerrada;
  const podeMexerPecas = responsavel && ACEITA_PECAS.includes(ordem.status);
  const proximo = PROXIMO[ordem.status];
  const cor = statusCor[ordem.status];

  const iniciarEdicao = () => {
    setEdicao({ diagnostico: ordem.diagnostico ?? '', valor_orcado: String(ordem.valor_orcado), valor_final: String(ordem.valor_final) });
    setEditando(true);
  };
  const salvarEdicao = () =>
    executar(async () => {
      await api('PUT', `/api/v1/ordens/${ordem.id}`, {
        diagnostico: edicao.diagnostico,
        valor_orcado: Number(edicao.valor_orcado.replace(',', '.')),
        valor_final: Number(edicao.valor_final.replace(',', '.')),
      });
      setEditando(false);
    });

  return (
    <Fundo>
      <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
        <View style={e.cabecalho}>
          <View style={{ flex: 1 }}>
            <Text style={e.numero}>{numeroOS(ordem.id)}</Text>
            <Text style={e.cliente}>{ordem.cliente_nome}</Text>
          </View>
          <View style={e.status}>
            <View style={[e.ponto, { backgroundColor: cor }]} />
            <Text style={e.statusTexto}>{statusRotulo[ordem.status]}</Text>
          </View>
        </View>
        {(ordem.aguardando_peca || ordem.estoque_em_disputa || ordem.cancelamento_solicitado) && (
          <View style={e.avisos}>
            {ordem.aguardando_peca && <Aviso texto="Aguardando peça: falta estoque para concluir o reparo." />}
            {ordem.pecas
              .filter((p) => p.em_disputa)
              .map((p) => (
                <Aviso
                  key={p.peca_id}
                  texto={`Estoque em disputa: ${p.nome} (há ${p.estoque}) também é pedida por ${p.concorrentes.map(numeroOS).join(', ') || 'outras ordens'}.`}
                />
              ))}
            {ordem.cancelamento_solicitado && <Aviso texto="Cancelamento solicitado; aguardando decisão do dono." />}
          </View>
        )}

        <Secao titulo="Cliente">
          <Linha rotulo="Telefone" valor={ordem.cliente_telefone} mono />
        </Secao>
        <Secao titulo="Aparelho">
          <Linha rotulo="Tipo" valor={ordem.aparelho_tipo} />
          <Linha rotulo="Marca e modelo" valor={`${ordem.aparelho_marca} ${ordem.aparelho_modelo}`} />
          {!!ordem.aparelho_numero_serie && <Linha rotulo="Nº de série" valor={ordem.aparelho_numero_serie} />}
          <Linha rotulo="Defeito relatado" valor={ordem.defeito_relatado} />
        </Secao>

        <Secao
          titulo="Atendimento"
          direita={
            podeEditar && !editando ? (
              <Pressable onPress={iniciarEdicao}>
                <Text style={s.acao}>Editar</Text>
              </Pressable>
            ) : undefined
          }
        >
          <Linha rotulo="Responsável" valor={ordem.tecnico_nome ?? 'Sem responsável'} />
          <Linha rotulo="Aberta em" valor={data(ordem.data_abertura)} mono />
          {!!ordem.data_entrega && <Linha rotulo="Entregue em" valor={data(ordem.data_entrega)} mono />}
          {editando ? (
            <View style={{ paddingVertical: 12, gap: 12 }}>
              <Campo
                rotulo="Diagnóstico"
                value={edicao.diagnostico}
                onChangeText={(v) => setEdicao({ ...edicao, diagnostico: v })}
                multiline
              />
              <Campo
                rotulo="Valor orçado (R$)"
                value={edicao.valor_orcado}
                keyboardType="decimal-pad"
                onChangeText={(v) => setEdicao({ ...edicao, valor_orcado: v })}
              />
              <Campo
                rotulo="Valor final (R$)"
                value={edicao.valor_final}
                keyboardType="decimal-pad"
                onChangeText={(v) => setEdicao({ ...edicao, valor_final: v })}
              />
              <Botao texto="Salvar" ocupado={ocupado} aoPressionar={salvarEdicao} />
              <Botao texto="Cancelar edição" secundario aoPressionar={() => setEditando(false)} />
            </View>
          ) : (
            <>
              <Linha rotulo="Diagnóstico" valor={ordem.diagnostico ?? '—'} />
              <Linha rotulo="Valor orçado" valor={moeda(ordem.valor_orcado)} mono />
              <Linha rotulo="Valor final" valor={moeda(ordem.valor_final)} mono />
            </>
          )}
        </Secao>

        <Secao
          titulo={`Peças (${ordem.pecas.length})`}
          direita={
            podeMexerPecas ? (
              <Pressable onPress={() => setSeletorAberto(true)}>
                <Text style={s.acao}>+ Adicionar</Text>
              </Pressable>
            ) : undefined
          }
        >
          {ordem.pecas.length === 0 && <Text style={[s.itemSub, { paddingVertical: 12 }]}>Nenhuma peça vinculada</Text>}
          {ordem.pecas.map((p) => (
            <Linha
              key={p.peca_id}
              rotulo={`${p.quantidade}× ${p.nome}`}
              valor={
                p.baixada
                  ? 'Baixada do estoque'
                  : p.estoque < p.quantidade
                    ? `Falta estoque (${p.estoque})`
                    : p.em_disputa
                      ? 'Reservada · em disputa'
                      : 'Reservada'
              }
              direita={
                podeMexerPecas ? (
                  <Pressable
                    hitSlop={8}
                    onPress={() =>
                      confirmar(
                        'Remover peça',
                        `Remover ${p.nome} desta ordem?${p.baixada ? ' Ela volta ao estoque.' : ''}`,
                        chamar('DELETE', `/pecas/${p.peca_id}`),
                        true,
                      )
                    }
                  >
                    <Ionicons name="trash-outline" size={18} color={cores.texto50} />
                  </Pressable>
                ) : undefined
              }
            />
          ))}
        </Secao>

        <Secao titulo="Histórico">
          {ordem.historico.map((h) => (
            <View key={h.id} style={e.evento}>
              <View style={[e.eventoPonto, { backgroundColor: statusCor[h.status] }]} />
              <View style={{ flex: 1 }}>
                <Text style={e.eventoStatus}>{statusRotulo[h.status]}</Text>
                <Text style={e.eventoData}>
                  {data(h.registrado_em)}
                  {h.observacao ? ` — ${h.observacao}` : ''}
                </Text>
              </View>
            </View>
          ))}
        </Secao>

        {!encerrada && responsavel && (
          <View style={{ gap: 10, marginTop: 8 }}>
            {proximo && (
              <Botao
                texto={`Avançar para ${statusRotulo[proximo].toLowerCase()}`}
                cor={statusCor[proximo]}
                ocupado={ocupado}
                aoPressionar={() =>
                  dono && ordem.tecnico_id === null ? setEscolhendoTecnico(true) : executar(chamar('PATCH', '/status', { status: proximo }))
                }
              />
            )}
            {dono && CANCELAVEIS.includes(ordem.status) && (
              <Botao
                texto="Cancelar ordem"
                cor={cores.perigo}
                secundario
                ocupado={ocupado}
                aoPressionar={() =>
                  confirmar(
                    'Cancelar ordem',
                    'As peças baixadas voltam ao estoque.',
                    chamar('PATCH', '/status', { status: 'cancelado' }),
                    true,
                  )
                }
              />
            )}
            {dono && ordem.cancelamento_solicitado && (
              <Botao
                texto="Descartar pedido de cancelamento"
                secundario
                ocupado={ocupado}
                aoPressionar={() => executar(chamar('DELETE', '/cancelamento'))}
              />
            )}
            {!dono && !ordem.cancelamento_solicitado && CANCELAVEIS.includes(ordem.status) && (
              <Botao
                texto="Solicitar cancelamento"
                cor={cores.perigo}
                secundario
                ocupado={ocupado}
                aoPressionar={() =>
                  confirmar('Solicitar cancelamento', 'O dono será avisado e decide.', chamar('POST', '/cancelamento', {}), true)
                }
              />
            )}
          </View>
        )}
        <SeletorTecnico
          aberto={escolhendoTecnico}
          titulo={`OS #${ordem.id} · ${ordem.cliente_nome}`}
          aoFechar={() => setEscolhendoTecnico(false)}
          aoEscolher={(tecnico) =>
            executar(async () => {
              await api('PUT', `/api/v1/ordens/${ordem.id}`, { tecnico_id: tecnico.id });
              await api('PATCH', `/api/v1/ordens/${ordem.id}/status`, { status: proximo });
            })
          }
        />
        <SeletorPeca
          aberto={seletorAberto}
          aoFechar={() => setSeletorAberto(false)}
          aoEscolher={(peca) => executar(chamar('POST', `/pecas/${peca.id}`, { quantidade: 1 }))}
        />
      </ScrollView>
    </Fundo>
  );
}

const Aviso = ({ texto }: { texto: string }) => (
  <View style={e.aviso}>
    <Ionicons name="alert-circle-outline" size={16} color={cores.alerta} />
    <Text style={e.avisoTexto}>{texto}</Text>
  </View>
);

const e = estilos(() => ({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  numero: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, fontVariant: ['tabular-nums'] },
  cliente: { color: cores.texto, fontFamily: fonte.forte, fontSize: tamanho.lg, letterSpacing: -0.3 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: raio.chip,
    paddingHorizontal: espaco.md,
    height: 32,
  },
  ponto: { width: 6, height: 6, borderRadius: 3 },
  statusTexto: { color: cores.texto70, fontFamily: fonte.regular, fontSize: tamanho.xs },
  avisos: {
    backgroundColor: cores.superficie,
    borderRadius: raio.card,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espaco.lg,
    paddingVertical: espaco.xs,
  },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingVertical: espaco.sm },
  avisoTexto: { color: cores.alerta, fontFamily: fonte.regular, fontSize: tamanho.xs, flex: 1 },
  evento: { flexDirection: 'row', gap: espaco.md, paddingVertical: espaco.md, alignItems: 'flex-start' },
  eventoPonto: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  eventoStatus: { color: cores.texto, fontFamily: fonte.regular, fontSize: tamanho.sm },
  eventoData: { color: cores.texto50, fontFamily: fonte.regular, fontSize: tamanho.xs, marginTop: 2, fontVariant: ['tabular-nums'] },
}));
