import React from 'react';
import { Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LayoutDashboard, Users, ClipboardCheck, CalendarClock, UserCog } from 'lucide-react-native';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminEmployeesScreen from '../screens/admin/AdminEmployeesScreen';
import AdminEmployeeDetailScreen from '../screens/admin/AdminEmployeeDetailScreen';
import AdminAttendanceScreen from '../screens/admin/AdminAttendanceScreen';
import AdminLeavesScreen from '../screens/admin/AdminLeavesScreen';
import AdminProfileScreen from '../screens/admin/AdminProfileScreen';
import { COLORS, SHADOWS } from '../constants/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: COLORS.indigo,
      tabBarInactiveTintColor: COLORS.textMuted,
      tabBarStyle: {
        backgroundColor: COLORS.white,
        borderTopColor: COLORS.borderLight,
        borderTopWidth: 1,
        height: Platform.OS === 'ios' ? 84 : 64,
        paddingTop: 6,
        paddingBottom: Platform.OS === 'ios' ? 24 : 8,
        ...SHADOWS.sm,
      },
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '700',
      },
      tabBarIcon: ({ color, focused }) => {
        const strokeWidth = focused ? 2.4 : 1.9;
        if (route.name === 'Dashboard') return <LayoutDashboard size={21} color={color} strokeWidth={strokeWidth} />;
        if (route.name === 'Employees') return <Users size={21} color={color} strokeWidth={strokeWidth} />;
        if (route.name === 'Attendance') return <ClipboardCheck size={21} color={color} strokeWidth={strokeWidth} />;
        if (route.name === 'Leaves') return <CalendarClock size={21} color={color} strokeWidth={strokeWidth} />;
        return <UserCog size={21} color={color} strokeWidth={strokeWidth} />;
      },
    })}
  >
    <Tab.Screen name="Dashboard" component={AdminDashboardScreen} />
    <Tab.Screen name="Employees" component={AdminEmployeesScreen} />
    <Tab.Screen name="Attendance" component={AdminAttendanceScreen} />
    <Tab.Screen name="Leaves" component={AdminLeavesScreen} />
    <Tab.Screen name="Profile" component={AdminProfileScreen} />
  </Tab.Navigator>
);

const AdminNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <Stack.Screen name="AdminTabs" component={AdminTabs} />
    <Stack.Screen name="AdminEmployeeDetail" component={AdminEmployeeDetailScreen} />
  </Stack.Navigator>
);

export default AdminNavigator;
