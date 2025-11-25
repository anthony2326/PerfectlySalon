import { useState, useEffect } from "react"
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import supabase from "../../utils/supabase"

const CATEGORY_COLORS = {
  hair: '#dc2626',
  nails: '#db2777',
  waxing: '#9333ea',
  facial: '#2563eb',
  footcare: '#16a34a',
  lashes: '#d97706',
}

const CATEGORY_ICONS = {
  hair: 'cut-outline',
  nails: 'hand-left-outline',
  waxing: 'sparkles-outline',
  facial: 'happy-outline',
  footcare: 'fitness-outline',
  lashes: 'eye-outline',
}

export default function RemoveServiceScreen({ onBack }) {
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [deletingServiceId, setDeletingServiceId] = useState(null)

  useEffect(() => {
    fetchServicesWithCategories()
  }, [])

  const fetchServicesWithCategories = async () => {
    try {
      setIsLoading(true)

      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from('service_categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true })

      if (categoriesError) throw categoriesError

      // Fetch all services
      const { data: servicesData, error: servicesError } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true })

      if (servicesError) throw servicesError

      // Group services by category
      const groupedServices = categoriesData.map(category => ({
        ...category,
        services: servicesData.filter(service => service.category_id === category.id)
      }))

      setCategories(groupedServices)
    } catch (error) {
      console.error('Error fetching data:', error)
      Alert.alert("Error", "Failed to load services")
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemoveService = (service) => {
    Alert.alert(
      "Remove Service",
      `Are you sure you want to remove "${service.name}"? This action cannot be undone.`,
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => confirmRemoveService(service.id)
        }
      ]
    )
  }

  const confirmRemoveService = async (serviceId) => {
    setDeletingServiceId(serviceId)

    try {
      // Soft delete by setting is_active to false
      const { error } = await supabase
        .from('services')
        .update({ is_active: false })
        .eq('id', serviceId)

      if (error) throw error

      // Update local state - remove the service from the category
      setCategories(prevCategories =>
        prevCategories.map(category => ({
          ...category,
          services: category.services.filter(service => service.id !== serviceId)
        }))
      )

      Alert.alert("Success", "Service removed successfully!")
    } catch (error) {
      console.error('Error removing service:', error)
      Alert.alert("Error", `Failed to remove service: ${error.message}`)
    } finally {
      setDeletingServiceId(null)
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#db2777" />
          <Text style={styles.loadingText}>Loading services...</Text>
        </View>
      </SafeAreaView>
    )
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
            <Text style={styles.headerTitle}>Remove Service</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
          {/* Warning Message */}
          <View style={styles.warningBox}>
            <Ionicons name="warning-outline" size={24} color="#dc2626" />
            <Text style={styles.warningText}>
              Removing a service will hide it from your service list. This action cannot be undone.
            </Text>
          </View>

          {categories.map((category) => (
            <View key={category.id} style={styles.categorySection}>
              {/* Category Header */}
              <View style={styles.categoryHeader}>
                <View style={[
                  styles.categoryIconContainer,
                  { backgroundColor: (CATEGORY_COLORS[category.slug] || '#6b7280') + '20' }
                ]}>
                  <Ionicons
                    name={CATEGORY_ICONS[category.slug] || 'star-outline'}
                    size={24}
                    color={CATEGORY_COLORS[category.slug] || '#6b7280'}
                  />
                </View>
                <View style={styles.categoryInfo}>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  <Text style={styles.categoryCount}>
                    {category.services.length} {category.services.length === 1 ? 'service' : 'services'}
                  </Text>
                </View>
              </View>

              {/* Services List */}
              {category.services.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No services in this category</Text>
                </View>
              ) : (
                category.services.map((service) => (
                  <View key={service.id} style={styles.serviceCard}>
                    <View style={styles.serviceInfo}>
                      <Text style={styles.serviceName}>{service.name}</Text>
                      {service.subtitle && (
                        <Text style={styles.serviceSubtitle}>{service.subtitle}</Text>
                      )}
                      <Text style={styles.priceText}>₱{service.price.toFixed(2)}</Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.removeButton,
                        deletingServiceId === service.id && styles.removeButtonDisabled
                      ]}
                      onPress={() => handleRemoveService(service)}
                      disabled={deletingServiceId === service.id}
                    >
                      {deletingServiceId === service.id ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Ionicons name="trash-outline" size={20} color="#ffffff" />
                          <Text style={styles.removeButtonText}>Remove</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6b7280",
    fontWeight: "600",
  },
  headerContainer: {
    backgroundColor: "#ffffff",
    borderBottomWidth: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    paddingTop: Platform.OS === 'ios' ? 0 : 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 34,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1f2937",
    letterSpacing: 0.3,
  },
  headerRight: {
    width: 40,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fee2e2",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: "#dc2626",
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: "#991b1b",
    fontWeight: "600",
    marginLeft: 12,
    lineHeight: 20,
  },
  categorySection: {
    marginBottom: 32,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: "#e5e7eb",
  },
  categoryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1f2937",
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  categoryCount: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
  },
  emptyState: {
    padding: 24,
    alignItems: "center",
  },
  emptyStateText: {
    fontSize: 14,
    color: "#9ca3af",
    fontStyle: "italic",
  },
  serviceCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  serviceInfo: {
    flex: 1,
    marginRight: 12,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 2,
  },
  serviceSubtitle: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
    marginBottom: 4,
  },
  priceText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#16a34a",
    letterSpacing: 0.2,
  },
  removeButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#dc2626",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  removeButtonDisabled: {
    backgroundColor: "#f87171",
    opacity: 0.6,
  },
  removeButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
    letterSpacing: 0.2,
  },
})