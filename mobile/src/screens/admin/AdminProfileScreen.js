import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { ProfileView } from '../../components/common';

const AdminProfileScreen = () => (
  <>
    <StatusBar style="light" />
    <ProfileView headerTitle="Admin Profile" />
  </>
);

export default AdminProfileScreen;
