import { useState } from "react"
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
  StyleSheet,
  Platform,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { settingsStyles as styles } from "./SettingsScreenStyles"

export default function SettingsScreen({ onBack, onNavigateToAddService, onNavigateToChangePrice, onNavigateToRemoveService }) {
  const handleAddNewServices = () => {
    console.log("Add New Services clicked")
    if (onNavigateToAddService) {
      onNavigateToAddService()
    }
  }

  const handleChangePrice = () => {
    console.log("Change Price clicked")
    if (onNavigateToChangePrice) {
      onNavigateToChangePrice()
    }
  }

  const handleRemoveService = () => {
    console.log("Remove Service clicked")
    if (onNavigateToRemoveService) {
      onNavigateToRemoveService()
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1f2937" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Settings</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
          {/* Logo Section */}
          <View style={styles.logoSection}>
            <View style={styles.logoImageContainer}>
              <Image 
                source={require("../../assets/logo.png")} 
                style={styles.logoImage} 
                resizeMode="cover" 
              />
            </View>
            <Text style={styles.logoTitle}>Perfectly Salon</Text>
            <Text style={styles.logoSubtitle}>Admin Settings</Text>
          </View>

          {/* Settings Options */}
          <View style={styles.settingsSection}>
            <Text style={styles.sectionTitle}>Service Management</Text>

            {/* Add New Services Button */}
            <TouchableOpacity 
              style={styles.settingButton}
              onPress={handleAddNewServices}
              activeOpacity={0.8}
            >
              <View style={styles.settingButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#dbeafe' }]}>
                  <Ionicons name="add-circle-outline" size={32} color="#2563eb" />
                </View>
                <View style={styles.settingTextContainer}>
                  <Text style={styles.settingButtonTitle}>Add New Services</Text>
                  <Text style={styles.settingButtonSubtitle}>Create and add new salon services</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>

            {/* Change Price Button */}
            <TouchableOpacity 
              style={styles.settingButton}
              onPress={handleChangePrice}
              activeOpacity={0.8}
            >
              <View style={styles.settingButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#dcfce7' }]}>
                  <Ionicons name="pricetag-outline" size={32} color="#16a34a" />
                </View>
                <View style={styles.settingTextContainer}>
                  <Text style={styles.settingButtonTitle}>Change Price</Text>
                  <Text style={styles.settingButtonSubtitle}>Update service pricing</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>

            {/* Remove Service Button */}
            <TouchableOpacity 
              style={styles.settingButton}
              onPress={handleRemoveService}
              activeOpacity={0.8}
            >
              <View style={styles.settingButtonContent}>
                <View style={[styles.iconContainer, { backgroundColor: '#fee2e2' }]}>
                  <Ionicons name="trash-outline" size={32} color="#dc2626" />
                </View>
                <View style={styles.settingTextContainer}>
                  <Text style={styles.settingButtonTitle}>Remove Service</Text>
                  <Text style={styles.settingButtonSubtitle}>Delete existing services</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}