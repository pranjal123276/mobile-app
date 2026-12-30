import React from 'react';
import { Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, CalendarCheck2, CalendarDays, User } from 'lucide-react-native';
import EmployeeDashboardScreen from '../screens/employee/EmployeeDashboardScreen';
import EmployeeAttendanceScreen from '../screens/employee/EmployeeAttendanceScreen';
import EmployeeLeaveScreen from '../screens/employee/EmployeeLeaveScreen';
import EmployeeProfileScreen from '../screens/employee/EmployeeProfileScreen';
import { COLORS, SHADOWS } from '../constants/theme';

const Tab = createBottomTabNavigator();

const EmployeeNavigator = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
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
        fontSize: 11.5,
        fontWeight: '700',
      },
      tabBarIcon: ({ color, focused }) => {
        const strokeWidth = focused ? 2.4 : 1.9;
        if (route.name === 'Home') return <Home size={22} color={color} strokeWidth={strokeWidth} />;
        if (route.name === 'Attendance') return <CalendarCheck2 size={22} color={color} strokeWidth={strokeWidth} />;
        if (route.name === 'Leave') return <CalendarDays size={22} color={color} strokeWidth={strokeWidth} />;
        return <User size={22} color={color} strokeWidth={strokeWidth} />;
      },
    })}
  >
    <Tab.Screen name="Home" component={EmployeeDashboardScreen} />
    <Tab.Screen name="Attendance" component={EmployeeAttendanceScreen} />
    <Tab.Screen name="Leave" component={EmployeeLeaveScreen} />
    <Tab.Screen name="Profile" component={EmployeeProfileScreen} />
  </Tab.Navigator>
);

export default EmployeeNavigator;
