// Cliente HTTP da API: descobre a URL em desenvolvimento, guarda o token e padroniza os erros.
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Em desenvolvimento, a API roda na mesma máquina que serve o Expo; o hostUri traz esse IP.
const hostDev = Constants.expoConfig?.hostUri?.split(':')[0];
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${hostDev ?? 'localhost'}:3000`;

// No celular o token fica no cofre do sistema; no navegador (só para desenvolvimento) não há
// SecureStore, então cai no localStorage.
const CHAVE_TOKEN = 'repairhub.token';
const web = Platform.OS === 'web';
export const lerToken = async () => (web ? localStorage.getItem(CHAVE_TOKEN) : SecureStore.getItemAsync(CHAVE_TOKEN));
export const gravarToken = async (token: string) =>
  web ? localStorage.setItem(CHAVE_TOKEN, token) : SecureStore.setItemAsync(CHAVE_TOKEN, token);
export const apagarToken = async () => (web ? localStorage.removeItem(CHAVE_TOKEN) : SecureStore.deleteItemAsync(CHAVE_TOKEN));

export class ErroApi extends Error {
  constructor(
    public status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

export async function api<T>(metodo: string, rota: string, corpo?: unknown): Promise<T> {
  const token = await lerToken();
  const resposta = await fetch(API_URL + rota, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (resposta.status === 204) return undefined as T;
  const dados = await resposta.json().catch(() => ({ erro: 'Resposta inválida do servidor.' }));
  if (!resposta.ok) throw new ErroApi(resposta.status, dados.erro ?? 'Erro desconhecido.');
  return dados as T;
}
