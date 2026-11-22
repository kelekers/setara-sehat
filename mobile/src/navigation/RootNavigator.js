import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { LoadingView } from '../components/StateViews';
import { COLORS } from '../theme/colors';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import WellbeingScreen from '../screens/wellbeing/WellbeingScreen';
import LogFormScreen from '../screens/wellbeing/LogFormScreen';
import ProfileScreen from '../screens/wellbeing/ProfileScreen';
import FacilitiesScreen from '../screens/facilities/FacilitiesScreen';
import FacilityDetailScreen from '../screens/facilities/FacilityDetailScreen';
import ArticlesScreen from '../screens/articles/ArticlesScreen';

const AuthStack = createNativeStackNavigator();
const MainStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { color: COLORS.textPrimary, fontWeight: '800', fontSize: 18 },
        headerShadowVisible: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size, focused }) => {
          const icons = {
            Beranda: focused ? 'heart' : 'heart-outline',
            Faskes: focused ? 'medkit' : 'medkit-outline',
            Artikel: focused ? 'book' : 'book-outline',
            Profil: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Beranda"
        component={WellbeingScreen}
        options={{ title: 'SetaraSehat' }}
      />
      <Tab.Screen
        name="Faskes"
        component={FacilitiesScreen}
        options={{ title: 'Faskes & Kesiapan' }}
      />
      <Tab.Screen
        name="Artikel"
        component={ArticlesScreen}
        options={{ title: 'Artikel Medis' }}
      />
      <Tab.Screen
        name="Profil"
        component={ProfileScreen}
        options={{ title: 'Profil Kesehatan' }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return <LoadingView message="Menyiapkan SetaraSehat..." />;
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? (
        <MainStack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.surface },
            headerTitleStyle: { color: COLORS.textPrimary, fontWeight: '700' },
            headerTintColor: COLORS.primary,
          }}
        >
          <MainStack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <MainStack.Screen
            name="LogForm"
            component={LogFormScreen}
            options={{ title: 'Input Log Harian' }}
          />
          <MainStack.Screen
            name="FacilityDetail"
            component={FacilityDetailScreen}
            options={{ title: 'Detail & Kesiapan Faskes' }}
          />
        </MainStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
