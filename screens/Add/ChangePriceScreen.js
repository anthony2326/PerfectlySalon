import { useState, useEffect } from "react"
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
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

export default function ChangePriceScreen({ onBack }) {
  const [categories, setCategories] = useState([])
  const [services, setServices] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingServiceId, setEditingServiceId] = useState(null)
  const [editPrice, setEditPrice] = useState("")
  const [isSaving, setIsSaving] = useState(false)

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
      setServices(servicesData)
    } catch (error) {
      console.error('Error fetching data:', error)
      Alert.alert("Error", "Failed to load services")
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditPrice = (serviceId, currentPrice) => {
    setEditingServiceId(serviceId)
    setEditPrice(currentPrice.toString())
  }

  const handleCancelEdit = () => {
    setEditingServiceId(null)
    setEditPrice("")
  }

  const handleSavePrice = async (serviceId) => {
    if (!editPrice.trim()) {
      Alert.alert("Error", "Please enter a valid price")
      return
    }

    const newPrice = parseFloat(editPrice)
    if (isNaN(newPrice) || newPrice < 0) {
      Alert.alert("Error", "Please enter a valid number")
      return
    }

    setIsSaving(true)

    try {
      const { error } = await supabase
        .from('services')
        .update({ price: newPrice })
        .eq('id', serviceId)

      if (error) throw error

      // Update local state
      setCategories(prevCategories =>
        prevCategories.map(category => ({
          ...category,
          services: category.services.map(service =>
            service.id === serviceId
              ? { ...service, price: newPrice }
              : service
          )
        }))
      )

      setEditingServiceId(null)
      setEditPrice("")
      Alert.alert("Success", "Price updated successfully!")
    } catch (error) {
      console.error('Error updating price:', error)
      Alert.alert("Error", `Failed to update price: ${error.message}`)
    } finally {
      setIsSaving(false)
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
            <Text style={styles.headerTitle}>Change Price</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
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
                    </View>

                    {editingServiceId === service.id ? (
                      // Edit Mode
                      <View style={styles.editContainer}>
                        <View style={styles.priceInputContainer}>
                          <Text style={styles.currencySymbol}>₱</Text>
                          <TextInput
                            style={styles.priceInput}
                            value={editPrice}
                            onChangeText={setEditPrice}
                            keyboardType="decimal-pad"
                            autoFocus
                            selectTextOnFocus
                          />
                        </View>
                        <View style={styles.editActions}>
                          <TouchableOpacity
                            style={[styles.actionButton, styles.cancelButton]}
                            onPress={handleCancelEdit}
                            disabled={isSaving}
                          >
                            <Ionicons name="close" size={20} color="#dc2626" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.actionButton, styles.saveButton]}
                            onPress={() => handleSavePrice(service.id)}
                            disabled={isSaving}
                          >
                            {isSaving ? (
                              <ActivityIndicator size="small" color="#ffffff" />
                            ) : (
                              <Ionicons name="checkmark" size={20} color="#ffffff" />
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      // View Mode
                      <View style={styles.priceContainer}>
                        <Text style={styles.priceText}>₱{service.price.toFixed(2)}</Text>
                        <TouchableOpacity
                          style={styles.editButton}
                          onPress={() => handleEditPrice(service.id, service.price)}
                        >
                          <Ionicons name="create-outline" size={20} color="#2563eb" />
                        </TouchableOpacity>
                      </View>
                    )}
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
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  priceText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#16a34a",
    letterSpacing: 0.2,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#dbeafe",
    justifyContent: "center",
    alignItems: "center",
  },
  editContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  priceInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#2563eb",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f2937",
    marginRight: 4,
  },
  priceInput: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f2937",
    minWidth: 80,
    padding: 0,
  },
  editActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#fee2e2",
  },
  saveButton: {
    backgroundColor: "#16a34a",
  },
})