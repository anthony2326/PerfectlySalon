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
import supabase from "../../utils/supabase" // Default export, no curly braces

const CATEGORIES = [
  { id: 'hair', name: 'Hair Styling', icon: 'cut-outline', color: '#dc2626' },
  { id: 'nails', name: 'Nail Care', icon: 'hand-left-outline', color: '#db2777' },
  { id: 'waxing', name: 'Waxing', icon: 'sparkles-outline', color: '#9333ea' },
  { id: 'facial', name: 'Facial', icon: 'happy-outline', color: '#2563eb' },
  { id: 'footcare', name: 'Foot Care', icon: 'fitness-outline', color: '#16a34a' },
  { id: 'lashes', name: 'Lashes', icon: 'eye-outline', color: '#d97706' },
]

export default function AddServiceScreen({ onBack }) {
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [serviceName, setServiceName] = useState("")
  const [subtitle, setSubtitle] = useState("")
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("")
  const [duration, setDuration] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [categories, setCategories] = useState([])

  // Fetch category IDs from database on mount
  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('service_categories')
        .select('id, slug, name')
        .eq('is_active', true)
      
      if (error) throw error
      
      // Map database categories to local CATEGORIES array
      const categoryMap = {}
      data.forEach(cat => {
        categoryMap[cat.slug] = cat.id
      })
      setCategories(categoryMap)
    } catch (error) {
      console.error('Error fetching categories:', error)
      Alert.alert("Error", "Failed to load categories")
    }
  }

  const handleSaveService = async () => {
    // Validation
    if (!selectedCategory) {
      Alert.alert("Error", "Please select a category")
      return
    }
    if (!serviceName.trim()) {
      Alert.alert("Error", "Please enter a service name")
      return
    }
    if (!price.trim()) {
      Alert.alert("Error", "Please enter a price")
      return
    }

    setIsLoading(true)

    try {
      // Get the actual category UUID from database
      const categoryId = categories[selectedCategory.id]
      
      if (!categoryId) {
        throw new Error("Category not found")
      }

      const serviceData = {
        category_id: categoryId,
        name: serviceName.trim(),
        subtitle: subtitle.trim() || null,
        description: description.trim() || null,
        price: parseFloat(price),
        duration: duration.trim() ? parseInt(duration) : null,
        display_order: 0,
        is_active: true,
      }

      console.log("Saving service:", serviceData)
      
      // Insert into Supabase
      const { data, error } = await supabase
        .from('services')
        .insert([serviceData])
        .select()

      if (error) throw error

      console.log("Service saved successfully:", data)
      
      Alert.alert(
        "Success",
        "Service added successfully!",
        [
          {
            text: "OK",
            onPress: () => {
              // Clear form
              setSelectedCategory(null)
              setServiceName("")
              setSubtitle("")
              setDescription("")
              setPrice("")
              setDuration("")
            }
          }
        ]
      )
    } catch (error) {
      console.error("Error saving service:", error)
      Alert.alert(
        "Error",
        `Failed to save service: ${error.message}`
      )
    } finally {
      setIsLoading(false)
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
            <Text style={styles.headerTitle}>Add New Service</Text>
          </View>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Category *</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryCard,
                    selectedCategory?.id === category.id && styles.categoryCardSelected
                  ]}
                  onPress={() => setSelectedCategory(category)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.categoryIcon, { backgroundColor: category.color + '20' }]}>
                    <Ionicons name={category.icon} size={28} color={category.color} />
                  </View>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  {selectedCategory?.id === category.id && (
                    <View style={styles.checkmark}>
                      <Ionicons name="checkmark-circle" size={24} color="#16a34a" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Service Details Form */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Service Details</Text>

            {/* Service Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Service Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Basic Haircut"
                value={serviceName}
                onChangeText={setServiceName}
                placeholderTextColor="#9ca3af"
              />
            </View>

            {/* Subtitle */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Subtitle (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Full Set, Fill Design"
                value={subtitle}
                onChangeText={setSubtitle}
                placeholderTextColor="#9ca3af"
              />
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter service description..."
                value={description}
                onChangeText={setDescription}
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            {/* Price and Duration Row */}
            <View style={styles.row}>
              {/* Price */}
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Price (₱) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              {/* Duration */}
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Duration (minutes)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="30"
                  value={duration}
                  onChangeText={setDuration}
                  keyboardType="number-pad"
                  placeholderTextColor="#9ca3af"
                />
              </View>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, isLoading && styles.saveButtonDisabled]}
            onPress={handleSaveService}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={24} color="#ffffff" />
                <Text style={styles.saveButtonText}>Save Service</Text>
              </>
            )}
          </TouchableOpacity>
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
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1f2937",
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  categoryCard: {
    width: "48%",
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    position: "relative",
  },
  categoryCardSelected: {
    borderColor: "#16a34a",
    backgroundColor: "#f0fdf4",
  },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1f2937",
    textAlign: "center",
  },
  checkmark: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  input: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#1f2937",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  textArea: {
    height: 100,
    paddingTop: 16,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  saveButton: {
    backgroundColor: "#16a34a",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#16a34a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.3,
  },
})