// Layout raiz: fontes, tema, sessão e a pilha de telas. As abas ficam em (tabs)/.
import { Inter_500Medium, Inter_600SemiBold, useFonts } from '@expo-google-fonts/inter';
import { ZenDots_400Regular } from '@expo-google-fonts/zen-dots';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from '@/lib/auth';
import { TemaProvider, useTema } from '@/lib/temaAtual';
import { fonte, TEMAS } from '@/lib/tema';

export default function Layout() {
  const [fontesProntas] = useFonts({ Inter_500Medium, Inter_600SemiBold, ZenDots_400Regular });
  if (!fontesProntas) return null;
  return <TemaProvider>{() => <LayoutComTema />}</TemaProvider>;
}

function LayoutComTema() {
  const { tema } = useTema();
  const paleta = TEMAS[tema];

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <Head>
        <title>RepairHub</title>
      </Head>
      <AuthProvider>
        <StatusBar style={paleta.claro ? 'dark' : 'light'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: paleta.degrade[0] },
            headerTintColor: paleta.texto,
            headerTitleStyle: { fontFamily: fonte.forte, fontSize: 17 },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            animation: 'slide_from_right',
            animationDuration: 220,
            contentStyle: { backgroundColor: paleta.fundo },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="ordem/nova" options={{ title: 'Nova ordem de serviço' }} />
          <Stack.Screen name="ordem/[id]" options={{ title: 'Ordem de serviço' }} />
          <Stack.Screen name="notificacoes" options={{ title: 'Notificações' }} />
          <Stack.Screen name="perfil" options={{ title: 'Meu perfil' }} />
          <Stack.Screen name="cliente/[id]" options={{ title: 'Cliente' }} />
          <Stack.Screen name="peca/[id]" options={{ title: 'Peça' }} />
          <Stack.Screen name="usuario/[id]" options={{ title: 'Usuário' }} />
        </Stack>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
