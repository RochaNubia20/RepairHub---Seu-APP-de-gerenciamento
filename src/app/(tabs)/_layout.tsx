// Barra de abas flutuante, só ícones; a aba ativa fica num círculo. Gerência só para o dono.
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { View, type ColorValue } from 'react-native';
import { Carregando } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { cores, TEMAS } from '@/lib/tema';
import { useTema } from '@/lib/temaAtual';

type Icone = keyof typeof Ionicons.glyphMap;
const aba = (titulo: string, icone: Icone, visivel = true) => ({
  title: titulo,
  href: visivel ? undefined : null,
  tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? cores.primaria : 'transparent',
      }}
    >
      <Ionicons name={icone} color={focused ? '#fff' : (color as string)} size={22} />
    </View>
  ),
});

// Barra de abas flutuante, só ícones; a aba ativa fica num círculo. Gerência só para o dono.
export default function TabsLayout() {
  const { tema } = useTema();
  const paleta = TEMAS[tema];
  const { usuario, carregando } = useAuth();
  if (carregando) return <Carregando />;
  if (!usuario) return <Redirect href="/login" />;
  const dono = usuario.perfil === 'dono';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: paleta.fundo },
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 24,
          marginHorizontal: dono ? 32 : 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: paleta.barra,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: paleta.bordaForte,
          paddingTop: 10,
          paddingBottom: 10,
          boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
        },
        tabBarItemStyle: { justifyContent: 'center', alignItems: 'center' },
        tabBarActiveTintColor: '#fff',
        tabBarInactiveTintColor: paleta.texto70,
      }}
    >
      <Tabs.Screen name="index" options={aba('Quadro', 'grid-outline')} />
      <Tabs.Screen name="clientes" options={aba('Clientes', 'people-outline')} />
      <Tabs.Screen name="pecas" options={aba('Peças', 'hardware-chip-outline')} />
      <Tabs.Screen name="analytics" options={aba('Analytics', 'stats-chart-outline', dono)} />
      <Tabs.Screen name="equipe" options={aba('Equipe', 'person-circle-outline', dono)} />
    </Tabs>
  );
}
