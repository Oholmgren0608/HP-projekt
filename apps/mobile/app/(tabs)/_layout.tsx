import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookOpen, House, MountainSnow, Timer, UserRound, type LucideIcon } from "~/components/icons";
import { FONT, useTheme } from "~/theme/theme";

const TABS: { name: string; title: string; Icon: LucideIcon }[] = [
  { name: "index", title: "Översikt", Icon: House },
  { name: "ova", title: "Öva", Icon: BookOpen },
  { name: "prov", title: "Prov", Icon: Timer },
  { name: "sherpan", title: "Sherpan", Icon: MountainSnow },
  { name: "profil", title: "Profil", Icon: UserRound },
];

export default function TabsLayout() {
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.brand,
        tabBarInactiveTintColor: c.inkMuted,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line, borderTopWidth: 2, height: 60 + bottom, paddingTop: 4 },
        tabBarLabelStyle: { fontFamily: FONT.bold, fontSize: 11 },
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: c.paper },
      }}
    >
      {TABS.map(({ name, title, Icon }) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <Icon color={color as string} size={size} /> }} />
      ))}
    </Tabs>
  );
}
