import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Controls';
import { LoadingView } from '../components/StateViews';
import { cardShadow, COLORS, pillShadow } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { prefetchSecondaryTabs } from '../services/prefetchTabs';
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
    card: COLORS.surface,
    text: COLORS.textPrimary,
    border: COLORS.border,
  },
};

const headers = {
  headerShadowVisible: false,
  headerStyle: { backgroundColor: COLORS.background },
  headerTintColor: COLORS.textPrimary,
  headerTitleStyle: { color: COLORS.textPrimary, fontSize: 17.5, fontWeight: '600' },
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

function FloatingTabBar({ state, descriptors, navigation }) {
  const { bottom } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardOpen) return null;

  const compact = width / fontScale < 330;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockWrapper, { paddingBottom: Math.max(bottom, 12) }]}
    >
      <View style={styles.dockCapsule}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.dockItem,
                isFocused ? styles.dockItemActive : styles.dockItemInactive,
                pressed && { opacity: 0.78 },
              ]}
            >
              <Icon
                name={icons[route.name][isFocused ? 1 : 0]}
                size={20}
                color={isFocused ? COLORS.textPrimary : COLORS.textMuted}
              />
              {!compact && (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.dockLabel,
                    isFocused ? styles.dockLabelActive : styles.dockLabelInactive,
                  ]}
                >
                  {label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MainTabs() {
  useEffect(() => {
    const timer = setTimeout(() => {
      prefetchSecondaryTabs();
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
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
  const { user, isAuthenticated, isBootstrapping } = useAuth();
  if (isBootstrapping) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <LoadingView message="Menyiapkan SetaraSehat…" />
      </View>
    );
  }
  return (
    <NavigationContainer theme={theme}>
      {isAuthenticated ? (
        <MainStack.Navigator key={user?.id || 'authenticated'} screenOptions={headers}>
          <MainStack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
          <MainStack.Screen
            name="LogForm"
            component={LogFormScreen}
            options={{ title: 'Catatan Harian' }}
          />
          <MainStack.Screen
            name="FacilityDetail"
            component={FacilityDetailScreen}
            options={{ title: 'Detail Faskes' }}
          />
          <MainStack.Screen
            name="DestinationDetail"
            component={DestinationDetailScreen}
            options={{ title: 'Detail Wisata' }}
          />
          <MainStack.Screen
            name="StoryDetail"
            component={StoryDetailScreen}
            options={{ title: 'Cerita Budaya' }}
          />
          <MainStack.Screen
            name="ArticleDetail"
            component={ArticleDetailScreen}
            options={{ title: 'Baca Artikel' }}
          />
          <MainStack.Screen
            name="ProfileEdit"
            component={ProfileEditScreen}
            options={{ title: 'Edit Profil' }}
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

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 6,
    alignItems: 'center',
  },
  dockCapsule: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    padding: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(241, 234, 249, 0.94)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    ...cardShadow,
  },
  dockItem: {
    flex: 1,
    minHeight: 54,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    gap: 2,
  },
  dockItemActive: {
    backgroundColor: COLORS.surface,
    ...pillShadow,
  },
  dockItemInactive: {
    backgroundColor: 'rgba(195, 182, 214, 0.22)',
  },
  dockLabel: {
    fontSize: 10.5,
    lineHeight: 13,
    textAlign: 'center',
  },
  dockLabelActive: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  dockLabelInactive: {
    color: COLORS.textMuted,
    fontWeight: '600',
  },
});
