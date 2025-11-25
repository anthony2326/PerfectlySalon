import { useState, useEffect } from 'react';
import { StyleSheet, View, BackHandler, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import SplashScreen from './screens/Splash/SplashScreen';
import AdminLoginScreen from './screens/Login/LoginScreen';
import AdminDashboardScreen from './screens/Dashboard/DashboardScreen';
import InventoryScreen from './screens/Inventory/InventoryScreen';
import SchedulingScreen from './screens/Scheduling/SchedulingScreen';
import ClientsScreen from './screens/Clients/ClientsScreen';
import ReportScreen from './screens/Report/ReportScreen';
import AnnouncementScreen from './screens/Announcement/AnnouncementScreen';
import SettingsScreen from './screens/Settings/SettingsScreen';
import AddServiceScreen from './screens/Add/AddServiceScreen';
import ChangePriceScreen from './screens/Add/ChangePriceScreen';
import RemoveServiceScreen from './screens/Add/RemoveServiceScreen'; // Added import

export default function App() {
  const [isAppReady, setIsAppReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('adminLogin'); // 'adminLogin', 'adminDashboard', 'inventory', 'scheduling', 'clients', 'report', 'announcement', 'settings', 'addService', 'changePrice', 'removeService'
  const [screenHistory, setScreenHistory] = useState(['adminLogin']); // Track screen navigation history

  useEffect(() => {
    const initializeApp = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 2000));
        setIsAppReady(true);
        setTimeout(() => {
          setShowSplash(false);
        }, 500);
      } catch (error) {
        console.error('App initialization error:', error);
        setIsAppReady(true);
        setShowSplash(false);
      }
    };

    initializeApp();
  }, []);

  // Handle Android back button
  useEffect(() => {
    const backAction = () => {
      if (showSplash) {
        return true; // Don't do anything while splash is showing
      }

      if (screenHistory.length > 1) {
        // Go back to previous screen
        const newHistory = [...screenHistory];
        newHistory.pop(); // Remove current screen
        const previousScreen = newHistory[newHistory.length - 1];
        
        setScreenHistory(newHistory);
        setCurrentScreen(previousScreen);
        return true; // Prevent default back button behavior
      } else {
        // If we're at the login screen (first screen), allow app to close
        return false;
      }
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [screenHistory, showSplash]);

  // Helper function to navigate to a new screen
  const navigateToScreen = (screenName) => {
    setScreenHistory([...screenHistory, screenName]);
    setCurrentScreen(screenName);
  };

  // Helper function to go back
  const goBack = () => {
    if (screenHistory.length > 1) {
      const newHistory = [...screenHistory];
      newHistory.pop();
      const previousScreen = newHistory[newHistory.length - 1];
      
      setScreenHistory(newHistory);
      setCurrentScreen(previousScreen);
    }
  };

  // Show splash screen while loading
  if (showSplash) {
    return <SplashScreen isReady={isAppReady} />;
  }

  // Show remove service screen
  if (currentScreen === 'removeService') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <RemoveServiceScreen
          onBack={() => {
            console.log('Back to settings');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show change price screen
  if (currentScreen === 'changePrice') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <ChangePriceScreen
          onBack={() => {
            console.log('Back to settings');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show add service screen
  if (currentScreen === 'addService') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <AddServiceScreen
          onBack={() => {
            console.log('Back to settings');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show settings screen
  if (currentScreen === 'settings') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <SettingsScreen
          onBack={() => {
            console.log('Back to dashboard');
            goBack();
          }}
          onNavigateToAddService={() => {
            console.log('Navigate to Add Service');
            navigateToScreen('addService');
          }}
          onNavigateToChangePrice={() => {
            console.log('Navigate to Change Price');
            navigateToScreen('changePrice');
          }}
          onNavigateToRemoveService={() => {
            console.log('Navigate to Remove Service');
            navigateToScreen('removeService');
          }}
        />
      </View>
    );
  }

  // Show announcement screen
  if (currentScreen === 'announcement') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <AnnouncementScreen
          onBack={() => {
            console.log('Back to dashboard');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show report screen
  if (currentScreen === 'report') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <ReportScreen
          onBack={() => {
            console.log('Back to dashboard');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show clients screen
  if (currentScreen === 'clients') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <ClientsScreen
          onBack={() => {
            console.log('Back to dashboard');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show scheduling screen
  if (currentScreen === 'scheduling') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <SchedulingScreen
          onBack={() => {
            console.log('Back to dashboard');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show inventory screen
  if (currentScreen === 'inventory') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <InventoryScreen
          onBack={() => {
            console.log('Back to dashboard');
            goBack();
          }}
        />
      </View>
    );
  }

  // Show admin dashboard
  if (currentScreen === 'adminDashboard') {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <AdminDashboardScreen
          onLogout={() => {
            console.log('Admin logged out');
            // Reset history and go to login
            setScreenHistory(['adminLogin']);
            setCurrentScreen('adminLogin');
          }}
          onNavigateToInventory={() => {
            console.log('Navigate to Inventory');
            navigateToScreen('inventory');
          }}
          onNavigateToScheduling={() => {
            console.log('Navigate to Scheduling');
            navigateToScreen('scheduling');
          }}
          onNavigateToClients={() => {
            console.log('Navigate to Clients');
            navigateToScreen('clients');
          }}
          onNavigateToReport={() => {
            console.log('Navigate to Report');
            navigateToScreen('report');
          }}
          onNavigateToAnnouncement={() => {
            console.log('Navigate to Announcement');
            navigateToScreen('announcement');
          }}
          onNavigateToSettings={() => {
            console.log('Navigate to Settings');
            navigateToScreen('settings');
          }}
        />
      </View>
    );
  }

  // Show admin login screen
  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      <AdminLoginScreen
        onAdminLogin={() => {
          console.log('Admin logged in - Navigate to dashboard');
          navigateToScreen('adminDashboard');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});