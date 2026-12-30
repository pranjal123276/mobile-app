import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { ProfileView } from '../../components/common';

const EmployeeProfileScreen = () => (
  <>
    <StatusBar style="light" />
    <ProfileView headerTitle="My Profile" />
  </>
);

export default EmployeeProfileScreen;
