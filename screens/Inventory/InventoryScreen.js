import { useState, useEffect, useRef } from "react"
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import supabase from "../../utils/supabase"
import { inventoryStyles as styles, width } from "./InventoryScreenStyles"

export default function InventoryScreen({ onBack, navigation }) {
  const [fadeAnim] = useState(new Animated.Value(0))
  const scrollY = useRef(new Animated.Value(0)).current
  const [menuVisible, setMenuVisible] = useState(false)
  const [menuAnim] = useState(new Animated.Value(-width * 0.8))
  const [inventory, setInventory] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filterCategory, setFilterCategory] = useState("All")
  
  // Modal states
  const [modalVisible, setModalVisible] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [currentItem, setCurrentItem] = useState(null)
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    quantity: "",
    unit: "pieces",
    min_stock: "",
  })

  const predefinedCategories = [
    "Hair Care",
    "Nail Care",
    "Skin Care",
    "Tools",
    "Equipment",
    "Supplies",
  ]

  const units = ["pieces", "bottles", "tubes", "boxes", "kg", "liters", "ml", "grams"]

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start()

    loadInventory()
    const cleanup = setupRealtimeSubscription()
    return cleanup
  }, [])

  const setupRealtimeSubscription = () => {
    console.log("[INVENTORY] Setting up real-time subscription...")

    const channel = supabase
      .channel("inventory-realtime-channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "inventory",
        },
        (payload) => {
          console.log("[INVENTORY] Real-time event:", payload.eventType)

          if (payload.eventType === "INSERT") {
            setInventory((current) => [payload.new, ...current])
          } else if (payload.eventType === "UPDATE") {
            setInventory((current) =>
              current.map((item) => (item.id === payload.new.id ? payload.new : item))
            )
          } else if (payload.eventType === "DELETE") {
            setInventory((current) => current.filter((item) => item.id !== payload.old.id))
          }
        }
      )
      .subscribe((status) => {
        console.log("[INVENTORY] Subscription status:", status)
      })

    return () => {
      console.log("[INVENTORY] Cleaning up subscription")
      supabase.removeChannel(channel)
    }
  }

  const loadInventory = async () => {
    try {
      console.log("[INVENTORY] Loading inventory from database...")
      setLoading(true)

      const { data, error } = await supabase
        .from("inventory")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) {
        console.error("[INVENTORY] Error loading inventory:", error)
        Alert.alert("Error", "Failed to load inventory")
      } else {
        console.log("[INVENTORY] Loaded", data?.length || 0, "items")
        setInventory(data || [])
      }
    } catch (err) {
      console.error("[INVENTORY] Exception:", err)
      Alert.alert("Error", "An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await loadInventory()
    setRefreshing(false)
  }

  const handleScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: false,
  })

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

  const openAddModal = () => {
    setEditMode(false)
    setCurrentItem(null)
    setFormData({
      name: "",
      category: predefinedCategories[0],
      quantity: "",
      unit: "pieces",
      min_stock: "",
    })
    setModalVisible(true)
  }

  const openEditModal = (item) => {
    setEditMode(true)
    setCurrentItem(item)
    setFormData({
      name: item.name,
      category: item.category,
      quantity: item.quantity.toString(),
      unit: item.unit,
      min_stock: item.min_stock.toString(),
    })
    setModalVisible(true)
  }

  const closeModal = () => {
    setModalVisible(false)
    setEditMode(false)
    setCurrentItem(null)
    setFormData({
      name: "",
      category: "",
      quantity: "",
      unit: "pieces",
      min_stock: "",
    })
  }

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert("Validation Error", "Please enter item name")
      return false
    }
    if (!formData.category.trim()) {
      Alert.alert("Validation Error", "Please select a category")
      return false
    }
    if (!formData.quantity.trim() || isNaN(formData.quantity) || parseInt(formData.quantity) < 0) {
      Alert.alert("Validation Error", "Please enter a valid quantity")
      return false
    }
    if (!formData.min_stock.trim() || isNaN(formData.min_stock) || parseInt(formData.min_stock) < 0) {
      Alert.alert("Validation Error", "Please enter a valid minimum stock")
      return false
    }
    return true
  }

  const handleSave = async () => {
    if (!validateForm()) return

    try {
      const itemData = {
        name: formData.name.trim(),
        category: formData.category,
        quantity: parseInt(formData.quantity),
        unit: formData.unit,
        min_stock: parseInt(formData.min_stock),
        updated_at: new Date().toISOString(),
      }

      if (editMode && currentItem) {
        // Update existing item
        const { error } = await supabase
          .from("inventory")
          .update(itemData)
          .eq("id", currentItem.id)

        if (error) {
          console.error("[INVENTORY] Update error:", error)
          Alert.alert("Error", "Failed to update item")
        } else {
          Alert.alert("Success", "Item updated successfully")
          closeModal()
        }
      } else {
        // Add new item
        const { error } = await supabase
          .from("inventory")
          .insert([itemData])

        if (error) {
          console.error("[INVENTORY] Insert error:", error)
          Alert.alert("Error", "Failed to add item")
        } else {
          Alert.alert("Success", "Item added successfully")
          closeModal()
        }
      }
    } catch (err) {
      console.error("[INVENTORY] Exception:", err)
      Alert.alert("Error", "An unexpected error occurred")
    }
  }

  const handleDelete = (item) => {
    Alert.alert(
      "Delete Item",
      `Are you sure you want to delete "${item.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const { error } = await supabase
                .from("inventory")
                .delete()
                .eq("id", item.id)

              if (error) {
                console.error("[INVENTORY] Delete error:", error)
                Alert.alert("Error", "Failed to delete item")
              } else {
                Alert.alert("Success", "Item deleted successfully")
              }
            } catch (err) {
              console.error("[INVENTORY] Exception:", err)
              Alert.alert("Error", "An unexpected error occurred")
            }
          },
        },
      ]
    )
  }

  const getStockStatus = (quantity, minStock) => {
    if (quantity === 0) return { status: "Out of Stock", color: "#dc2626" }
    if (quantity <= minStock) return { status: "Low Stock", color: "#f59e0b" }
    return { status: "In Stock", color: "#16a34a" }
  }

  const getCategoryIcon = (category) => {
    const icons = {
      "Hair Care": "cut-outline",
      "Nail Care": "hand-left-outline",
      "Skin Care": "water-outline",
      "Tools": "build-outline",
      "Equipment": "hardware-chip-outline",
      "Supplies": "cube-outline",
    }
    return icons[category] || "cube-outline"
  }

  const categories = ["All", ...new Set(inventory.map((item) => item.category))]

  const filteredInventory = filterCategory === "All" 
    ? inventory 
    : inventory.filter((item) => item.category === filterCategory)

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#1f2937" />
            </TouchableOpacity>

            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Inventory</Text>
            </View>

            <TouchableOpacity style={styles.hamburgerButton} onPress={toggleMenu}>
              <View style={styles.hamburgerLine} />
              <View style={styles.hamburgerLine} />
              <View style={styles.hamburgerLine} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Category Filter */}
      <View style={styles.filterContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.filterChip,
                filterCategory === category && styles.filterChipActive,
              ]}
              onPress={() => setFilterCategory(category)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterChipText,
                  filterCategory === category && styles.filterChipTextActive,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onTouchStart={closeMenu}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#db2777"]} />
        }
      >
        <View style={styles.contentContainer}>
          {/* Stats Section */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{inventory.length}</Text>
              <Text style={styles.statLabel}>Total Items</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: "#f59e0b" }]}>
                {inventory.filter((i) => i.quantity <= i.min_stock && i.quantity > 0).length}
              </Text>
              <Text style={styles.statLabel}>Low Stock</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: "#dc2626" }]}>
                {inventory.filter((i) => i.quantity === 0).length}
              </Text>
              <Text style={styles.statLabel}>Out of Stock</Text>
            </View>
          </View>

          {/* Inventory List */}
          <View style={styles.inventorySection}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#db2777" />
                <Text style={styles.loadingText}>Loading inventory...</Text>
              </View>
            ) : filteredInventory.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="cube-outline" size={64} color="#d1d5db" />
                <Text style={styles.emptyText}>No items found</Text>
                <Text style={styles.emptySubtext}>
                  {filterCategory === "All" 
                    ? "Add your first inventory item"
                    : `No items in ${filterCategory} category`}
                </Text>
              </View>
            ) : (
              filteredInventory.map((item) => {
                const stockInfo = getStockStatus(item.quantity, item.min_stock)
                return (
                  <View key={item.id} style={styles.inventoryCard}>
                    <View style={styles.inventoryCardHeader}>
                      <View style={styles.inventoryCardLeft}>
                        <View style={styles.iconCircle}>
                          <Ionicons 
                            name={getCategoryIcon(item.category)} 
                            size={24} 
                            color="#db2777" 
                          />
                        </View>
                        <View style={styles.inventoryInfo}>
                          <Text style={styles.inventoryName}>{item.name}</Text>
                          <Text style={styles.inventoryCategory}>{item.category}</Text>
                        </View>
                      </View>
                      <View style={[styles.stockBadge, { backgroundColor: stockInfo.color + "20" }]}>
                        <Text style={[styles.stockBadgeText, { color: stockInfo.color }]}>
                          {stockInfo.status}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.inventoryCardBody}>
                      <View style={styles.inventoryDetail}>
                        <Text style={styles.detailLabel}>Quantity</Text>
                        <Text style={styles.detailValue}>
                          {item.quantity} {item.unit}
                        </Text>
                      </View>
                      <View style={styles.inventoryDetail}>
                        <Text style={styles.detailLabel}>Min Stock</Text>
                        <Text style={styles.detailValue}>
                          {item.min_stock} {item.unit}
                        </Text>
                      </View>
                    </View>

                    {item.quantity <= item.min_stock && item.quantity > 0 && (
                      <View style={styles.warningBanner}>
                        <Ionicons name="warning-outline" size={16} color="#f59e0b" />
                        <Text style={styles.warningText}>
                          Stock below minimum level
                        </Text>
                      </View>
                    )}

                    {/* Action Buttons */}
                    <View style={styles.actionButtonsContainer}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.editBtn]}
                        onPress={() => openEditModal(item)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="pencil" size={18} color="#fff" />
                        <Text style={styles.actionBtnText}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.deleteBtn]}
                        onPress={() => handleDelete(item)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash" size={18} color="#fff" />
                        <Text style={styles.actionBtnText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )
              })
            )}
          </View>
        </View>
      </ScrollView>

      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fabButton}
        onPress={openAddModal}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {menuVisible && <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={closeMenu} />}

      <Animated.View style={[styles.sideMenu, { transform: [{ translateX: menuAnim }] }]}>
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>Menu</Text>
        </View>

        <View style={styles.menuItems}>
          <TouchableOpacity style={styles.menuItem} onPress={() => { closeMenu(); onBack(); }}>
            <Ionicons name="arrow-back-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>BACK TO DASHBOARD</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={closeMenu}>
            <Ionicons name="cube-outline" size={20} color="#db2777" style={{ marginRight: 12 }} />
            <Text style={[styles.menuItemText, { color: "#db2777" }]}>INVENTORY</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Add/Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalContainer}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={closeModal}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editMode ? "Edit Item" : "Add New Item"}
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Name Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Item Name *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.name}
                  onChangeText={(text) => setFormData({ ...formData, name: text })}
                  placeholder="Enter item name"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              {/* Category Picker */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Category *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {predefinedCategories.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryOption,
                        formData.category === cat && styles.categoryOptionActive,
                      ]}
                      onPress={() => setFormData({ ...formData, category: cat })}
                    >
                      <Text
                        style={[
                          styles.categoryOptionText,
                          formData.category === cat && styles.categoryOptionTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Quantity Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Quantity *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.quantity}
                  onChangeText={(text) => setFormData({ ...formData, quantity: text })}
                  placeholder="Enter quantity"
                  placeholderTextColor="#9ca3af"
                  keyboardType="numeric"
                />
              </View>

              {/* Unit Picker */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Unit *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {units.map((u) => (
                    <TouchableOpacity
                      key={u}
                      style={[
                        styles.unitOption,
                        formData.unit === u && styles.unitOptionActive,
                      ]}
                      onPress={() => setFormData({ ...formData, unit: u })}
                    >
                      <Text
                        style={[
                          styles.unitOptionText,
                          formData.unit === u && styles.unitOptionTextActive,
                        ]}
                      >
                        {u}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Min Stock Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Minimum Stock *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.min_stock}
                  onChangeText={(text) => setFormData({ ...formData, min_stock: text })}
                  placeholder="Enter minimum stock level"
                  placeholderTextColor="#9ca3af"
                  keyboardType="numeric"
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={closeModal}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSave}
                activeOpacity={0.7}
              >
                <Text style={styles.saveButtonText}>
                  {editMode ? "Update" : "Add Item"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  )
}