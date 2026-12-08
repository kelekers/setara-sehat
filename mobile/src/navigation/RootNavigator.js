import React from 'react';
import { Text, useWindowDimensions } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Controls';
import { LoadingView } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import WellbeingScreen from '../screens/wellbeing/WellbeingScreen';
import LogFormScreen from '../screens/wellbeing/LogFormScreen';
import ProfileScreen, { ProfileEditScreen } from '../screens/wellbeing/ProfileScreen';
import FacilitiesScreen from '../screens/facilities/FacilitiesScreen';
import FacilityDetailScreen from '../screens/facilities/FacilityDetailScreen';
import ArticlesScreen, { ArticleDetailScreen } from '../screens/articles/ArticlesScreen';
import DestinationsScreen from '../screens/tourism/DestinationsScreen';
import DestinationDetailScreen from '../screens/tourism/DestinationDetailScreen';
import StoryDetailScreen from '../screens/tourism/StoryDetailScreen';

const AuthStack = createNativeStackNavigator();
const MainStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.background,
    text: COLORS.textPrimary,
    border: COLORS.border,
  },
};
const headers = {
  headerShadowVisible: false,
  headerTintColor: COLORS.primary,
  headerTitleStyle: { color: COLORS.textPrimary, fontSize: 18 },
  headerBackTitle: 'Kembali',
  headerBackButtonDisplayMode: 'minimal',
};
const icons = {
  Beranda: ['home-outline', 'home'],
  Faskes: ['medkit-outline', 'medkit'],
  Wisata: ['compass-outline', 'compass'],
  Artikel: ['book-outline', 'book'],
  Profil: ['person-outline', 'person'],
};

function MainTabs() {
  const { bottom } = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  // Allow long accessibility labels to wrap on small devices.
  const large = width / fontScale < 275;
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: bottom + Math.max(58, 40 + Math.ceil((large ? 28 : 16) * fontScale)),
          paddingBottom: bottom + 3,
          paddingTop: 3,
        },
        tabBarAccessibilityLabel: route.name,
        tabBarLabel: ({ color }) => (
          <Text style={{ fontSize: 12, fontWeight: '600', textAlign: 'center', color }}>
            {route.name}
          </Text>
        ),
        tabBarIcon: ({ color, focused }) => (
          <Icon name={icons[route.name][focused ? 1 : 0]} size={21} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Beranda" component={WellbeingScreen} />
      <Tab.Screen name="Faskes" component={FacilitiesScreen} />
      <Tab.Screen name="Wisata" component={DestinationsScreen} />
      <Tab.Screen name="Artikel" component={ArticlesScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, isBootstrapping } = useAuth();
  if (isBootstrapping) return <LoadingView message="Menyiapkan SetaraSehat…" />;
  return (
    <NavigationContainer theme={theme}>
      {isAuthenticated ? (
        <MainStack.Navigator screenOptions={headers}>
          <MainStack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
          <MainStack.Screen
            name="LogForm"
            component={LogFormScreen}
            options={{ title: 'Catatan harian' }}
          />
          <MainStack.Screen
            name="FacilityDetail"
            component={FacilityDetailScreen}
            options={{ title: 'Detail faskes' }}
          />
          <MainStack.Screen
            name="DestinationDetail"
            component={DestinationDetailScreen}
            options={{ title: 'Detail wisata' }}
          />
          <MainStack.Screen
            name="StoryDetail"
            component={StoryDetailScreen}
            options={{ title: 'Cerita budaya' }}
          />
          <MainStack.Screen
            name="ArticleDetail"
            component={ArticleDetailScreen}
            options={{ title: 'Baca artikel' }}
          />
          <MainStack.Screen
            name="ProfileEdit"
            component={ProfileEditScreen}
            options={{ title: 'Edit profil' }}
          />
        </MainStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={headers}>
          <AuthStack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <AuthStack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Pendaftaran' }}
          />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
