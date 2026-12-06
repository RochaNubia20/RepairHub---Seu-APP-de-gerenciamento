// Tema escolhido pelo usuário: persistência no aparelho e remontagem da árvore ao trocar.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { aplicarTema, TEMA_PADRAO, TEMAS, type NomeTema } from './tema';

const CHAVE = 'repairhub.tema';
const web = Platform.OS === 'web';
const ler = async () => (web ? localStorage.getItem(CHAVE) : SecureStore.getItemAsync(CHAVE));
const gravar = async (v: string) => (web ? localStorage.setItem(CHAVE, v) : SecureStore.setItemAsync(CHAVE, v));

const Contexto = createContext<{ tema: NomeTema; trocarTema: (t: NomeTema) => void }>({ tema: TEMA_PADRAO, trocarTema: () => {} });

// Guarda a escolha no aparelho e remonta a árvore (via `key` no layout raiz) para todas as telas
// lerem as novas cores.
export function TemaProvider({ children }: { children: (tema: NomeTema) => ReactNode }) {
  const [tema, setTema] = useState<NomeTema | null>(null);
  useEffect(() => {
    ler().then((salvo) => {
      const nome = salvo && salvo in TEMAS ? (salvo as NomeTema) : TEMA_PADRAO;
      aplicarTema(nome);
      setTema(nome);
    });
  }, []);
  const trocarTema = (nome: NomeTema) => {
    aplicarTema(nome);
    setTema(nome);
    gravar(nome);
  };
  if (!tema) return null;
  return <Contexto.Provider value={{ tema, trocarTema }}>{children(tema)}</Contexto.Provider>;
}

export const useTema = () => useContext(Contexto);
