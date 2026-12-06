// Sessão do usuário: login, logout, restauração ao abrir o app e atualização do perfil em memória.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, apagarToken, gravarToken, lerToken } from './api';
import type { Usuario } from './tipos';

interface Sessao {
  usuario: Usuario | null;
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
  atualizarUsuario: (dados: Partial<Usuario>) => void;
}

const Contexto = createContext<Sessao>(null!);

// O JWT carrega id e perfil; guardamos os dados do usuário em memória e o token no cofre do aparelho.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  // Ao abrir o app com token guardado, busca o perfil na API (também confirma que o acesso continua ativo).
  useEffect(() => {
    lerToken()
      .then(async (token) => {
        if (!token) return;
        try {
          setUsuario(await api<Usuario>('GET', '/api/v1/perfil'));
        } catch {
          await apagarToken();
        }
      })
      .finally(() => setCarregando(false));
  }, []);

  const entrar = async (email: string, senha: string) => {
    const { token, usuario } = await api<{ token: string; usuario: Usuario }>('POST', '/api/v1/auth/login', { email, senha });
    await gravarToken(token);
    setUsuario(usuario);
  };
  const sair = async () => {
    await apagarToken();
    setUsuario(null);
  };

  const atualizarUsuario = (dados: Partial<Usuario>) => setUsuario((u) => (u ? { ...u, ...dados } : u));

  return <Contexto.Provider value={{ usuario, carregando, entrar, sair, atualizarUsuario }}>{children}</Contexto.Provider>;
}

export const useAuth = () => useContext(Contexto);
