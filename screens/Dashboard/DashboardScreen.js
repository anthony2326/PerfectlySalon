import { useState, useEffect, useRef } from "react"
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Image,
} from "react-native"

import { Ionicons } from "@expo/vector-icons"
import { adminDashboardStyles as styles, width } from "./DashboardScreenStyles"

export default function AdminDashboardScreen({ 
  onLogout, 
  navigation, 
  onNavigateToInventory, 
  onNavigateToScheduling,
  onNavigateToClients,
  onNavigateToReport,
  onNavigateToAnnouncement,
  onNavigateToSettings
}) {
  const [fadeAnim] = useState(new Animated.Value(0))
  const scrollY = useRef(new Animated.Value(0)).current
  const [menuVisible, setMenuVisible] = useState(false)
  const [menuAnim] = useState(new Animated.Value(-width * 0.8))

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start()
  }, [])

  const handleScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: false,
  })

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return "Good Morning"
    if (hour < 18) return "Good Afternoon"
    return "Good Evening"
  }

  const toggleMenu = () => {
    const toValue = menuVisible ? -width * 0.8 : 0
    Animated.timing(menuAnim, {
      toValue,
      duration: 300,
      useNativeDriver: true,
    }).start()
    setMenuVisible(!menuVisible)
  }

  const closeMenu = () => {
    if (menuVisible) {
      Animated.timing(menuAnim, {
        toValue: -width * 0.8,
        duration: 300,
        useNativeDriver: true,
      }).start()
      setMenuVisible(false)
    }
  }

  const navigateToInventory = () => {
    console.log("Navigate to Inventory")
    closeMenu()
    if (onNavigateToInventory) {
      onNavigateToInventory()
    }
  }

  const navigateToScheduling = () => {
    console.log("Navigate to Scheduling")
    closeMenu()
    if (onNavigateToScheduling) {
      onNavigateToScheduling()
    }
  }

  const navigateToClients = () => {
    console.log("Navigate to Clients")
    closeMenu()
    if (onNavigateToClients) {
      onNavigateToClients()
    }
  }

  const navigateToReport = () => {
    console.log("Navigate to Report")
    closeMenu()
    if (onNavigateToReport) {
      onNavigateToReport()
    }
  }

  const navigateToAnnouncement = () => {
    console.log("Navigate to Announcement")
    closeMenu()
    if (onNavigateToAnnouncement) {
      onNavigateToAnnouncement()
    }
  }

  const navigateToSettings = () => {
    console.log("Navigate to Settings")
    closeMenu()
    if (onNavigateToSettings) {
      onNavigateToSettings()
    }
  }

  const handleLogout = () => {
    closeMenu()
    if (onLogout) {
      onLogout()
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.logo}>
              <View style={styles.logoImageContainer}>
                <Image 
                  source={require("../../assets/logo.png")} 
                  style={styles.logoImage} 
                  resizeMode="cover" 
                />
              </View>
              <View>
                <Text style={styles.logoTitle}>Perfectly Salon</Text>
                <Text style={styles.adminBadge}>ADMIN PANEL</Text>
              </View>
            </View>

            <View style={styles.rightButtons}>
              <TouchableOpacity style={styles.hamburgerButton} onPress={toggleMenu}>
                <View style={styles.hamburgerLine} />
                <View style={styles.hamburgerLine} />
                <View style={styles.hamburgerLine} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onTouchStart={closeMenu}
      >
        <View style={styles.contentContainer}>
          {/* Welcome Section */}
          <View style={styles.welcomeSection}>
            <Text style={styles.greetingText}>{getGreeting()},</Text>
            <Text style={styles.userName}>Admin</Text>
            <Text style={styles.welcomeSubtitle}>Manage your salon operations</Text>
          </View>

          {/* Admin Actions Section */}
          <View style={styles.adminActionsSection}>
            <Text style={styles.sectionTitleText}>Dashboard</Text>
            
            {/* Inventory Button */}
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={navigateToInventory}
              activeOpacity={0.8}
            >
              <View style={styles.actionButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#fef2f2' }]}>
                  <Ionicons name="cube-outline" size={32} color="#dc2626" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonTitle}>Inventory</Text>
                  <Text style={styles.actionButtonSubtitle}>Manage products & stock</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>

            {/* Scheduling Button */}
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={navigateToScheduling}
              activeOpacity={0.8}
            >
              <View style={styles.actionButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#eff6ff' }]}>
                  <Ionicons name="calendar-outline" size={32} color="#2563eb" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonTitle}>Scheduling</Text>
                  <Text style={styles.actionButtonSubtitle}>View & manage appointments</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>

            {/* Clients Button */}
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={navigateToClients}
              activeOpacity={0.8}
            >
              <View style={styles.actionButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#f0fdf4' }]}>
                  <Ionicons name="people-outline" size={32} color="#16a34a" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonTitle}>Clients</Text>
                  <Text style={styles.actionButtonSubtitle}>Manage customer information</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>

            {/* Announcement Button */}
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={navigateToAnnouncement}
              activeOpacity={0.8}
            >
              <View style={styles.actionButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#faf5ff' }]}>
                  <Ionicons name="megaphone-outline" size={32} color="#9333ea" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonTitle}>Announcement</Text>
                  <Text style={styles.actionButtonSubtitle}>Post updates & notifications</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>

            {/* Report Button */}
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={navigateToReport}
              activeOpacity={0.8}
            >
              <View style={styles.actionButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#fef3c7' }]}>
                  <Ionicons name="bar-chart-outline" size={32} color="#d97706" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonTitle}>Report</Text>
                  <Text style={styles.actionButtonSubtitle}>View analytics & insights</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>

            {/* Settings Button */}
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={navigateToSettings}
              activeOpacity={0.8}
            >
              <View style={styles.actionButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#f3f4f6' }]}>
                  <Ionicons name="settings-outline" size={32} color="#4b5563" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonTitle}>Settings</Text>
                  <Text style={styles.actionButtonSubtitle}>Configure app preferences</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {menuVisible && <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={closeMenu} />}

      <Animated.View style={[styles.sideMenu, { transform: [{ translateX: menuAnim }] }]}>
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>Admin Menu</Text>
        </View>

        <View style={styles.menuItems}>
          <TouchableOpacity style={styles.menuItem} onPress={closeMenu}>
            <Ionicons name="home-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>DASHBOARD</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={navigateToInventory}>
            <Ionicons name="cube-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>INVENTORY</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={navigateToScheduling}>
            <Ionicons name="calendar-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>SCHEDULING</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={navigateToClients}>
            <Ionicons name="people-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>CLIENTS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={navigateToAnnouncement}>
            <Ionicons name="megaphone-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>ANNOUNCEMENT</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={navigateToReport}>
            <Ionicons name="bar-chart-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>REPORT</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={navigateToSettings}>
            <Ionicons name="settings-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>SETTINGS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#dc2626" style={{ marginRight: 12 }} />
            <Text style={[styles.menuItemText, { color: "#dc2626" }]}>LOG OUT</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  )
}