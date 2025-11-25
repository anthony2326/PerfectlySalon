import { useCallback } from "react"
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { LinearGradient } from "expo-linear-gradient"
import { StatusBar as ExpoStatusBar } from "expo-status-bar"
import { adminLoginScreenStyles as styles } from "../Login/LoginScreenStyles"  // Make sure this file exists
import { Shield } from "lucide-react-native"

export default function AdminLoginScreen({ onAdminLogin }) {
  const handleAdminLogin = useCallback(() => {
    if (onAdminLogin) {
      onAdminLogin()
    }
  }, [onAdminLogin])

  return (
    <SafeAreaView style={styles.container} edges={["left", "right", "top", "bottom"]}>
      <ExpoStatusBar style="auto" translucent={true} />
      <LinearGradient
        colors={["#c85878", "#d96b8c", "#c85878"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.flex}
          keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 20}
        >
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            scrollEnabled={true}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.content}>
              <View style={styles.card}>
                <View style={styles.header}>
                  <View style={styles.logoContainer}>
                    <Text style={styles.brandText}>Perfectly Salon</Text>
                    <View style={styles.logoCircle}>
                      <Image
                        source={require("../../assets/logo.png")}
                        style={styles.logoImage}
                        resizeMode="cover"
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.adminBadgeContainer}>
                  <View style={styles.adminBadge}>
                    <Shield size={24} color="#e91e63" />
                    <Text style={styles.adminBadgeText}>ADMIN</Text>
                  </View>
                </View>

                <View style={styles.welcomeSection}>
                  <Text style={styles.welcomeTitle}>Hi Admin! 👋</Text>
                  <Text style={styles.welcomeSubtitle}>
                    Welcome back to the admin dashboard.
                  </Text>
                  <Text style={styles.welcomeDescription}>
                    Click below to enter the dashboard and manage your salon.
                  </Text>
                </View>

                <View style={styles.form}>
                  {/* Admin Login Button */}
                  <TouchableOpacity
                    style={styles.adminLoginButton}
                    onPress={handleAdminLogin}
                    activeOpacity={0.8}
                  >
                    <Shield size={20} color="#ffffff" />
                    <Text style={styles.adminLoginButtonText}>Enter Dashboard</Text>
                  </TouchableOpacity>

                  <View style={styles.infoContainer}>
                    <Text style={styles.infoText}>
                      Access all administrative features and manage appointments, users, and services.
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  )
}