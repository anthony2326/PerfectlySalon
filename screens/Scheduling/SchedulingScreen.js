"use client"

import { useState, useEffect, useRef, useCallback } from "react"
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
import { schedulingStyles as styles, width } from "../Scheduling/SchedulingScreenStyles"

// ⚠️ CONFIGURE YOUR COLUMN NAMES HERE ⚠️
const COLUMN_MAPPING = {
  id: "id",
  clientName: "client_name",
  clientPhone: "client_phone",
  clientEmail: "client_email",
  service: "service_type",
  totalAmount: "total_amount",
  date: "appointment_date",
  time: "appointment_time",
  status: "status",
  notes: "notes",
  createdAt: "created_at",
  updatedAt: "updated_at",
}

const PAYMENT_METHODS = [{ id: "cash", name: "Cash", icon: "💵" }]

const STATUS_COLORS = {
  pending: "#f59e0b",
  confirmed: "#3b82f6", // Changed color
  completed: "#10b981", // Changed color
  cancelled: "#ef4444", // Changed color
}

// Helper function to generate a unique order number (can be replaced with a more robust solution)
const generateOrderNumber = () => {
  return `ORD-${Date.now()}` // Simplified
}

export default function SchedulingScreen({ onBack, navigation }) {
  const [fadeAnim] = useState(new Animated.Value(0))
  const scrollY = useRef(new Animated.Value(0)).current
  const [menuVisible, setMenuVisible] = useState(false)
  const [menuAnim] = useState(new Animated.Value(-width * 0.8))
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filterStatus, setFilterStatus] = useState("All")

  const [serviceCategories, setServiceCategories] = useState([])
  const [servicesByCategory, setServicesByCategory] = useState({})
  const [loadingServices, setLoadingServices] = useState(false)

  // Modal states
  const [modalVisible, setModalVisible] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [currentAppointment, setCurrentAppointment] = useState(null)
  const [formData, setFormData] = useState({
    [COLUMN_MAPPING.clientName]: "",
    [COLUMN_MAPPING.clientPhone]: "",
    [COLUMN_MAPPING.service]: "", // Assuming 'services' is defined elsewhere or will be populated, but it was not declared, hence this is now empty.
    [COLUMN_MAPPING.date]: "",
    [COLUMN_MAPPING.time]: "",
    [COLUMN_MAPPING.status]: "Pending",
    [COLUMN_MAPPING.notes]: "",
  })

  // Product Management States
  const [inventory, setInventory] = useState([])
  const [appointmentProducts, setAppointmentProducts] = useState({})
  const [productModalVisible, setProductModalVisible] = useState(false)
  const [selectedProducts, setSelectedProducts] = useState([])
  const [updatingProducts, setUpdatingProducts] = useState(false)

  // Wizard states
  const [bookingWizardVisible, setBookingWizardVisible] = useState(false)
  const [wizardStep, setWizardStep] = useState(1) // Changed from currentWizardStep to wizardStep
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [selectedServices, setSelectedServices] = useState({})
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]) // Default to today
  const [selectedTime, setSelectedTime] = useState("09:00") // Default to 9:00 AM
  const [selectedPayment, setSelectedPayment] = useState("cash") // Default to Cash
  const [bookingClientName, setBookingClientName] = useState("")
  const [bookingClientPhone, setBookingClientPhone] = useState("")
  const [bookingClientEmail, setBookingClientEmail] = useState("")
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [successModalVisible, setSuccessModalVisible] = useState(false)
  const [successBookingData, setSuccessBookingData] = useState(null)

  const [clients, setClients] = useState([]) // Declared clients
  const [loadingClients, setLoadingClients] = useState(false) // Declared loadingClients
  const [selectedClientId, setSelectedClientId] = useState(null) // Declared selectedClientId

  const statuses = ["pending", "confirmed", "completed", "cancelled"] // Changed to lowercase

  const loadClients = async () => {
    try {
      setLoadingClients(true)
      const { data, error } = await supabase.from("users").select("*").order("created_at", { ascending: false })

      if (error) {
        console.error("[SCHEDULING] Error loading clients:", error)
      } else {
        setClients(data || [])
      }
    } catch (err) {
      console.error("[SCHEDULING] Exception loading clients:", err)
    } finally {
      setLoadingClients(false)
    }
  }

  // Fetch appointments and services on component mount
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start()

    const initializeData = async () => {
      await loadServiceCategories() // Load services first
      await loadAppointments() // Then load appointments
      await fetchInventory()
      await loadClients()
    }

    initializeData()
    const cleanup = setupRealtimeSubscription()
    return cleanup
  }, [])

  const loadServiceCategories = async () => {
    try {
      setLoadingServices(true)

      // Load categories
      const { data: categories, error: catError } = await supabase
        .from("service_categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })

      if (catError) throw catError

      setServiceCategories(categories || [])

      // Load services for each category
      const servicesByCat = {}
      for (const category of categories || []) {
        const { data: categoryServices, error: servError } = await supabase
          .from("services")
          .select("*")
          .eq("category_id", category.id)
          .eq("is_active", true)
          .order("display_order", { ascending: true })

        if (servError) throw servError
        servicesByCat[category.id] = categoryServices || []
      }

      setServicesByCategory(servicesByCat)
    } catch (error) {
      console.error("[SERVICES] Error loading categories:", error)
      Alert.alert("Error", "Failed to load services from database")
    } finally {
      setLoadingServices(false)
    }
  }

  // Auto-cancel logic for overdue confirmed appointments
  useEffect(() => {
    const checkAndCancelOverdueAppointments = async () => {
      const now = new Date()

      for (const appointment of appointments) {
        if (appointment[COLUMN_MAPPING.status] !== "confirmed") {
          continue
        }

        try {
          let appointmentDateTime

          if (appointment[COLUMN_MAPPING.date].includes("-")) {
            const timePart = appointment[COLUMN_MAPPING.time].replace(/\s*(AM|PM)\s*/i, "").trim()
            appointmentDateTime = new Date(`${appointment[COLUMN_MAPPING.date]}T${timePart}`)

            if (appointment[COLUMN_MAPPING.time].match(/PM/i) && !appointment[COLUMN_MAPPING.time].startsWith("12")) {
              const hours = Number.parseInt(timePart.split(":")[0])
              appointmentDateTime.setHours(hours + 12)
            } else if (
              appointment[COLUMN_MAPPING.time].match(/AM/i) &&
              appointment[COLUMN_MAPPING.time].startsWith("12")
            ) {
              appointmentDateTime.setHours(0)
            }
          } else {
            appointmentDateTime = new Date(`${appointment[COLUMN_MAPPING.date]} ${appointment[COLUMN_MAPPING.time]}`)
          }

          if (isNaN(appointmentDateTime.getTime())) {
            console.error(`[AUTO-CANCEL] Invalid date/time for appointment ${appointment[COLUMN_MAPPING.id]}`)
            continue
          }

          const oneHourInMs = 60 * 60 * 1000
          const cancelThreshold = new Date(appointmentDateTime.getTime() + oneHourInMs)

          if (now > cancelThreshold) {
            console.log(`[AUTO-CANCEL] Cancelling overdue appointment ${appointment[COLUMN_MAPPING.id]}`)

            const { error } = await supabase
              .from("appointments")
              .update({
                status: "cancelled",
                notes: `${appointment[COLUMN_MAPPING.notes] || ""}\n\n[AUTO-CANCELLED on ${now.toLocaleString()}: Customer did not arrive within 1 hour of scheduled time]`,
                updated_at: new Date().toISOString(),
              })
              .eq(COLUMN_MAPPING.id, appointment[COLUMN_MAPPING.id])

            if (error) {
              console.error(`[AUTO-CANCEL ERROR] Failed to cancel appointment:`, error)
            } else {
              console.log(`[AUTO-CANCEL SUCCESS] Appointment ${appointment[COLUMN_MAPPING.id]} cancelled`)

              if (appointment[COLUMN_MAPPING.clientEmail]) {
                await createNotification(
                  appointment[COLUMN_MAPPING.clientEmail],
                  appointment[COLUMN_MAPPING.id],
                  "Appointment Auto-Cancelled",
                  `Your appointment scheduled for ${appointment[COLUMN_MAPPING.date]} at ${appointment[COLUMN_MAPPING.time]} was automatically cancelled due to no-show.`,
                  "cancelled",
                )
              }

              await loadAppointments()
            }
          }
        } catch (err) {
          console.error(`[AUTO-CANCEL ERROR] Exception:`, err)
        }
      }
    }

    const timeoutId = setTimeout(() => {
      if (appointments.length > 0) {
        checkAndCancelOverdueAppointments()
      }
    }, 5000)

    const intervalId = setInterval(() => {
      if (appointments.length > 0) {
        checkAndCancelOverdueAppointments()
      }
    }, 60000)

    return () => {
      clearTimeout(timeoutId)
      clearInterval(intervalId)
    }
  }, [appointments])

  const setupRealtimeSubscription = () => {
    console.log("[SCHEDULING] Setting up real-time subscription...")

    const channel = supabase
      .channel("appointments-realtime-channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "appointments",
        },
        (payload) => {
          console.log("[SCHEDULING] Real-time event:", payload.eventType)

          if (payload.eventType === "INSERT") {
            setAppointments((current) => [payload.new, ...current])
          } else if (payload.eventType === "UPDATE") {
            setAppointments((current) =>
              current.map((item) => (item[COLUMN_MAPPING.id] === payload.new[COLUMN_MAPPING.id] ? payload.new : item)),
            )
          } else if (payload.eventType === "DELETE") {
            setAppointments((current) =>
              current.filter((item) => item[COLUMN_MAPPING.id] !== payload.old[COLUMN_MAPPING.id]),
            )
          }
        },
      )
      .subscribe((status) => {
        console.log("[SCHEDULING] Subscription status:", status)
      })

    return () => {
      console.log("[SCHEDULING] Cleaning up subscription")
      supabase.removeChannel(channel)
    }
  }

  const fetchInventory = async () => {
    try {
      console.log("[INVENTORY] Fetching inventory...")
      const { data, error } = await supabase.from("inventory").select("*").order("category").order("name")

      if (error) {
        console.error("[INVENTORY] Error fetching:", error)
      } else {
        console.log("[INVENTORY] Fetched", data?.length || 0, "items")
        setInventory(data || [])
      }
    } catch (err) {
      console.error("[INVENTORY] Exception:", err)
    }
  }

  const fetchAppointmentProducts = async (appointmentId) => {
    try {
      // Use supabase instead of supabaseClient
      const { data, error } = await supabase
        .from("appointment_products")
        .select(`
          *,
          inventory:product_id (
            id,
            name,
            category,
            quantity,
            unit
          )
        `)
        .eq("appointment_id", appointmentId)

      if (error) throw error
      return data || []
    } catch (err) {
      console.error("[PRODUCTS] Error fetching appointment products:", err)
      return []
    }
  }

  const resolveServiceDetails = (serviceItem) => {
    // If service already has name and price, return as is
    if (serviceItem.name && serviceItem.price !== undefined) {
      return {
        ...serviceItem,
        quantity: serviceItem.quantity || 1,
      }
    }

    // If service only has ID, look it up in servicesByCategory
    if (serviceItem.id) {
      const serviceId = String(serviceItem.id).trim()

      // Search through all categories to find the service
      for (const categoryId in servicesByCategory) {
        const categoryServices = servicesByCategory[categoryId] || []

        const foundService = categoryServices.find((s) => {
          // Compare UUIDs as strings
          const sId = String(s.id).trim()
          return sId === serviceId
        })

        if (foundService) {
          return {
            id: serviceItem.id,
            name: foundService.name,
            price: Number.parseFloat(foundService.price) || 0,
            quantity: serviceItem.quantity || 1,
          }
        }
      }
    }

    // Fallback if service not found
    return {
      ...serviceItem,
      name: serviceItem.name || "Unknown Service",
      price: 0,
      quantity: serviceItem.quantity || 1,
    }
  }

  const loadAppointments = async () => {
    try {
      setLoading(true)

      // Use supabase instead of supabaseClient
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .order(COLUMN_MAPPING.createdAt, { ascending: false })

      if (error) {
        console.error("[SCHEDULING] Error loading appointments:", error)
        Alert.alert("Error", `Failed to load appointments: ${error.message}`)
      } else {
        console.log("[SCHEDULING] Loaded", data?.length || 0, "appointments")

        const transformedData = data?.map((appointment) => {
          let serviceDisplay = "N/A"
          let totalAmount = 0
          let servicesArray = []

          if (appointment.services) {
            try {
              let parsedServices = appointment.services

              // If services is a string, parse it as JSON
              if (typeof appointment.services === "string") {
                try {
                  parsedServices = JSON.parse(appointment.services)
                } catch (parseError) {
                  console.log("[SCHEDULING] Services is not valid JSON:", appointment.services)
                  parsedServices = null // Ensure it's null if parsing fails
                }
              }

              // Handle array of services
              if (Array.isArray(parsedServices)) {
                servicesArray = parsedServices.map((s) => resolveServiceDetails(s))

                serviceDisplay = servicesArray
                  .map((s) => {
                    // Display service name with quantity if available
                    const qty = s.quantity ? ` (x${s.quantity})` : ""
                    return `${s.name || s.id || "Service"}${qty}`
                  })
                  .join(", ")

                totalAmount = servicesArray.reduce((sum, s) => {
                  const price = Number.parseFloat(s.price) || 0
                  const qty = Number.parseInt(s.quantity) || 1
                  return sum + price * qty
                }, 0)
              } else if (typeof parsedServices === "object" && parsedServices !== null) {
                // Handle single service object
                const resolvedService = resolveServiceDetails(parsedServices)
                serviceDisplay = resolvedService.name || resolvedService.id || "Service"
                totalAmount = Number.parseFloat(resolvedService.price) || 0
                servicesArray = [resolvedService] // Ensure it's an array for consistency
              } else if (parsedServices) {
                // If it's a string that couldn't be parsed, just display it
                serviceDisplay = String(parsedServices)
              }
            } catch (e) {
              console.log("[SCHEDULING] Could not parse services JSON:", e)
              serviceDisplay = String(appointment.services) // Fallback to original string if parsing fails
            }
          } else if (appointment.service_type) {
            serviceDisplay = appointment.service_type
          }

          const price = appointment.total_amount || totalAmount

          return {
            ...appointment,
            client_name: appointment.client_name || appointment.customer_name || "N/A", // Use client_name from mapping
            client_phone: appointment.client_phone || appointment.customer_phone || "N/A", // Use client_phone from mapping
            client_email: appointment.client_email || appointment.customer_email || "N/A", // Use client_email from mapping
            service_type: serviceDisplay,
            price: price > 0 ? `₱${price.toFixed(2)}` : "₱0.00",
            total_amount: price,
            services: servicesArray, // Store resolved services array
          }
        })

        setAppointments(transformedData || [])

        const productsData = {}
        for (const appointment of transformedData || []) {
          const products = await fetchAppointmentProducts(appointment[COLUMN_MAPPING.id])
          productsData[appointment[COLUMN_MAPPING.id]] = products
        }
        setAppointmentProducts(productsData)
      }
    } catch (err) {
      console.error("[SCHEDULING] Error in loadAppointments:", err)
      Alert.alert("Error", "Failed to load appointments")
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await loadAppointments()
    await fetchInventory()
    await loadServiceCategories()
    setRefreshing(false)
  }, [])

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
    setCurrentAppointment(null)
    const today = new Date().toISOString().split("T")[0]
    setFormData({
      [COLUMN_MAPPING.clientName]: "",
      [COLUMN_MAPPING.clientPhone]: "",
      [COLUMN_MAPPING.service]: "", // This needs to be populated correctly
      [COLUMN_MAPPING.date]: today,
      [COLUMN_MAPPING.time]: "09:00",
      [COLUMN_MAPPING.status]: "pending", // Changed default to lowercase
      [COLUMN_MAPPING.notes]: "",
    })
    setModalVisible(true)
  }

  const openEditModal = (appointment) => {
    setEditMode(true)
    setCurrentAppointment(appointment)
    setFormData({
      [COLUMN_MAPPING.clientName]: appointment[COLUMN_MAPPING.clientName],
      [COLUMN_MAPPING.clientPhone]: appointment[COLUMN_MAPPING.clientPhone],
      [COLUMN_MAPPING.service]: appointment[COLUMN_MAPPING.service],
      [COLUMN_MAPPING.date]: appointment[COLUMN_MAPPING.date],
      [COLUMN_MAPPING.time]: appointment[COLUMN_MAPPING.time],
      [COLUMN_MAPPING.status]: appointment[COLUMN_MAPPING.status],
      [COLUMN_MAPPING.notes]: appointment[COLUMN_MAPPING.notes] || "",
    })
    setModalVisible(true)
  }

  const closeModal = () => {
    setModalVisible(false)
    setEditMode(false)
    setCurrentAppointment(null)
  }

  const openProductModal = async (appointment) => {
    setCurrentAppointment(appointment)

    const existingProducts = await fetchAppointmentProducts(appointment[COLUMN_MAPPING.id])

    setSelectedProducts(
      existingProducts.map((p) => ({
        product_id: p.product_id,
        quantity_used: p.quantity_used,
        name: p.inventory?.name || "Unknown",
      })),
    )

    setProductModalVisible(true)
  }

  const closeProductModal = () => {
    setProductModalVisible(false)
    setCurrentAppointment(null)
    setSelectedProducts([])
  }

  const handleAddProduct = () => {
    setSelectedProducts([...selectedProducts, { product_id: "", quantity_used: 1, name: "" }])
  }

  const handleRemoveProduct = (index) => {
    setSelectedProducts(selectedProducts.filter((_, i) => i !== index))
  }

  const handleProductChange = (index, field, value) => {
    const updated = [...selectedProducts]
    updated[index][field] = value

    if (field === "product_id") {
      const product = inventory.find((p) => p.id === Number.parseInt(value))
      updated[index].name = product?.name || ""
    }

    setSelectedProducts(updated)
  }

  const handleSaveProducts = async () => {
    if (!currentAppointment) return

    try {
      setUpdatingProducts(true)

      // Use supabase instead of supabaseClient
      await supabase.from("appointment_products").delete().eq("appointment_id", currentAppointment[COLUMN_MAPPING.id])

      if (selectedProducts.length > 0) {
        const productsToInsert = selectedProducts
          .filter((p) => p.product_id && p.quantity_used > 0)
          .map((p) => ({
            appointment_id: currentAppointment[COLUMN_MAPPING.id],
            product_id: Number.parseInt(p.product_id),
            quantity_used: Number.parseInt(p.quantity_used),
          }))

        if (productsToInsert.length > 0) {
          const { error } = await supabase.from("appointment_products").insert(productsToInsert)

          if (error) throw error
        }
      }

      Alert.alert("Success", "Products updated successfully!")
      closeProductModal()
      await loadAppointments()
    } catch (err) {
      console.error("[PRODUCTS] Failed to save:", err)
      Alert.alert("Error", `Failed to save products: ${err.message}`)
    } finally {
      setUpdatingProducts(false)
    }
  }

  const createNotification = async (userEmail, appointmentId, title, description, type) => {
    try {
      if (!userEmail) {
        console.error("[NOTIFICATION] Missing user email")
        return false
      }

      const notificationData = {
        user_email: userEmail,
        appointment_id: appointmentId,
        title: title,
        description: description,
        type: type,
        is_read: false,
        created_at: new Date().toISOString(),
      }

      // Use supabase instead of supabaseClient
      const { error } = await supabase.from("notifications").insert(notificationData)

      if (error) {
        console.error("[NOTIFICATION] Error:", error)
        return false
      }

      console.log("[NOTIFICATION] Created successfully")
      return true
    } catch (err) {
      console.error("[NOTIFICATION] Exception:", err)
      return false
    }
  }

  const validateForm = () => {
    if (!formData[COLUMN_MAPPING.clientName]?.trim()) {
      Alert.alert("Validation Error", "Please enter client name")
      return false
    }
    if (!formData[COLUMN_MAPPING.clientPhone]?.trim()) {
      Alert.alert("Validation Error", "Please enter client phone")
      return false
    }
    if (!formData[COLUMN_MAPPING.service]?.trim()) {
      Alert.alert("Validation Error", "Please select a service")
      return false
    }
    if (!formData[COLUMN_MAPPING.date]?.trim()) {
      Alert.alert("Validation Error", "Please select a date")
      return false
    }
    if (!formData[COLUMN_MAPPING.time]?.trim()) {
      Alert.alert("Validation Error", "Please select a time")
      return false
    }
    return true
  }

  const handleSave = async () => {
    if (!validateForm()) return

    try {
      const appointmentData = {
        [COLUMN_MAPPING.clientName]: formData[COLUMN_MAPPING.clientName].trim(),
        [COLUMN_MAPPING.clientPhone]: formData[COLUMN_MAPPING.clientPhone].trim(),
        [COLUMN_MAPPING.service]: formData[COLUMN_MAPPING.service],
        [COLUMN_MAPPING.date]: formData[COLUMN_MAPPING.date],
        [COLUMN_MAPPING.time]: formData[COLUMN_MAPPING.time],
        [COLUMN_MAPPING.status]: formData[COLUMN_MAPPING.status],
        [COLUMN_MAPPING.notes]: formData[COLUMN_MAPPING.notes].trim(),
        [COLUMN_MAPPING.updatedAt]: new Date().toISOString(),
      }

      if (editMode && currentAppointment) {
        // Use supabase instead of supabaseClient
        const { error } = await supabase
          .from("appointments")
          .update(appointmentData)
          .eq(COLUMN_MAPPING.id, currentAppointment[COLUMN_MAPPING.id])

        if (error) {
          console.error("[SCHEDULING] Update error:", error)
          Alert.alert("Error", "Failed to update appointment")
        } else {
          Alert.alert("Success", "Appointment updated successfully")
          closeModal()
          loadAppointments() // Reload appointments after update
        }
      } else {
        // Use supabase instead of supabaseClient
        const { error } = await supabase.from("appointments").insert([appointmentData])

        if (error) {
          console.error("[SCHEDULING] Insert error:", error)
          Alert.alert("Error", "Failed to add appointment")
        } else {
          Alert.alert("Success", "Appointment added successfully")
          closeModal()
          loadAppointments() // Reload appointments after insert
        }
      }
    } catch (err) {
      console.error("[SCHEDULING] Exception:", err)
      Alert.alert("Error", "An unexpected error occurred")
    }
  }

  const handleStatusUpdate = async (appointment, newStatus) => {
    if (newStatus === "completed") {
      const products = appointmentProducts[appointment[COLUMN_MAPPING.id]] || []
      if (products.length === 0) {
        Alert.alert(
          "No Products Assigned",
          "⚠️ No products are assigned to this appointment. Inventory will not be deducted. Continue?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Continue",
              onPress: () => performStatusUpdate(appointment, newStatus),
            },
          ],
        )
        return
      }
    }

    performStatusUpdate(appointment, newStatus)
  }

  const performStatusUpdate = async (appointment, newStatus) => {
    try {
      console.log("[SCHEDULING] Updating status to:", newStatus)

      const updateData = {
        [COLUMN_MAPPING.status]: newStatus,
        updated_at: new Date().toISOString(),
      }

      // Use supabase instead of supabaseClient
      const { data, error } = await supabase
        .from("appointments")
        .update(updateData)
        .eq(COLUMN_MAPPING.id, appointment[COLUMN_MAPPING.id])
        .select()

      if (error) {
        console.error("[SCHEDULING] Status update error:", error)
        Alert.alert("Update Failed", `Failed to update status: ${error.message}`)
      } else {
        console.log("[SCHEDULING] Update successful")

        if (appointment[COLUMN_MAPPING.clientEmail]) {
          let notificationTitle = ""
          let notificationDescription = ""

          switch (newStatus) {
            case "confirmed":
              notificationTitle = "Booking Confirmed! 🎉"
              notificationDescription = `Your appointment for ${appointment[COLUMN_MAPPING.service]} on ${appointment[COLUMN_MAPPING.date]} at ${appointment[COLUMN_MAPPING.time]} has been confirmed.`
              break

            case "cancelled":
              notificationTitle = "Booking Cancelled"
              notificationDescription = `Your appointment scheduled on ${appointment[COLUMN_MAPPING.date]} at ${appointment[COLUMN_MAPPING.time]} has been cancelled.`
              break

            case "completed":
              notificationTitle = "Service Completed! ✨"
              notificationDescription = `Thank you for visiting us! Your appointment on ${appointment[COLUMN_MAPPING.date]} has been completed.`
              break

            default:
              notificationTitle = "Booking Status Updated"
              notificationDescription = `Your appointment status has been updated to: ${newStatus}`
          }

          await createNotification(
            appointment[COLUMN_MAPPING.clientEmail],
            appointment[COLUMN_MAPPING.id],
            notificationTitle,
            notificationDescription,
            newStatus,
          )
        }

        if (newStatus === "completed") {
          Alert.alert("Success", "✅ Appointment completed! Inventory has been automatically updated.")
        } else {
          Alert.alert("Success", `Appointment marked as ${newStatus}`)
        }

        await loadAppointments()
        await fetchInventory()
      }
    } catch (err) {
      console.error("[SCHEDULING] Exception:", err)
      Alert.alert("Error", `An unexpected error occurred: ${err.message}`)
    }
  }

  const handleCancel = (appointment) => {
    Alert.alert(
      "Cancel Appointment",
      `Are you sure you want to cancel appointment for "${appointment[COLUMN_MAPPING.clientName]}"?`,
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: () => handleStatusUpdate(appointment, "cancelled"),
        },
      ],
    )
  }

  const getStatusColor = (status) => {
    return STATUS_COLORS[status?.toLowerCase()] || "#6b7280" // Use STATUS_COLORS mapping
  }

  const getServiceIcon = (service) => {
    if (!service) return "briefcase" // Default icon
    const lower = service.toLowerCase()
    if (lower.includes("hair")) return "cut" // Changed icon name
    if (lower.includes("nail")) return "sparkles" // Changed icon name
    if (lower.includes("wax")) return "flame" // Changed icon name
    if (lower.includes("facial")) return "face" // Changed icon name
    if (lower.includes("lash")) return "eye" // Added lash icon
    return "briefcase" // Default icon
  }

  const formatDate = (dateString) => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  const formatTime = (timeString) => {
    if (!timeString) return "N/A"

    // Check if it's already in a common 12-hour format
    if (timeString.includes("AM") || timeString.includes("PM")) {
      return timeString
    }

    // Assume it's in 24-hour format and convert
    if (timeString.includes(":")) {
      const [hours, minutes] = timeString.split(":")
      const hour = Number.parseInt(hours) // Use parseInt for robustness
      const ampm = hour >= 12 ? "PM" : "AM"
      const displayHour = hour % 12 || 12 // Handle midnight (00:xx) and noon (12:xx)
      return `${displayHour}:${minutes} ${ampm}`
    }

    return timeString // Return as is if format is unexpected
  }

  const statusFilters = ["All", ...statuses] // Use lowercase statuses array

  // Filter logic based on activeFilter state
  const filteredAppointments = appointments.filter((apt) => {
    if (filterStatus === "All") return true
    return apt[COLUMN_MAPPING.status]?.toLowerCase() === filterStatus.toLowerCase()
  })

  const openBookingWizard = () => {
    setWizardStep(1) // Changed from setCurrentWizardStep to setWizardStep
    setSelectedCategory(null)
    setSelectedServices({})
    setSelectedDate(new Date().toISOString().split("T")[0]) // Reset to today
    setSelectedTime("09:00") // Reset to default time
    setSelectedPayment("cash") // Reset to default payment
    setBookingClientName("")
    setBookingClientPhone("")
    setBookingClientEmail("")
    setCurrentMonth(new Date())
    setSelectedClientId(null) // Reset selectedClientId
    setBookingWizardVisible(true)
  }

  const closeBookingWizard = () => {
    setBookingWizardVisible(false)
  }

  const handleWizardNext = () => {
    // Validation logic remains the same, adjusted for new state names if necessary
    if (wizardStep === 1 && !selectedCategory) {
      Alert.alert("Validation", "Please select a service category")
      return
    }
    if (wizardStep === 2 && Object.keys(selectedServices).length === 0) {
      Alert.alert("Validation", "Please select at least one service")
      return
    }
    if (wizardStep === 3 && (!selectedDate || !selectedTime)) {
      Alert.alert("Validation", "Please select a date and time")
      return
    }
    if (wizardStep === 4 && !selectedPayment) {
      Alert.alert("Validation", "Please select a payment method")
      return
    }
    if (wizardStep === 5 && !bookingClientName.trim() && !selectedClientId) {
      Alert.alert("Validation", "Please select an existing client or enter your information")
      return
    }

    if (wizardStep < 6) {
      setWizardStep(wizardStep + 1)
    }
  }

  const handleWizardBack = () => {
    if (wizardStep > 1) {
      setWizardStep(wizardStep - 1)
    }
  }

  const handleSelectClient = (client) => {
    setSelectedClientId(client.id) // Use selectedClientId
    setBookingClientName(client.name || "")
    setBookingClientPhone(client.contact_number || "")
    setBookingClientEmail(client.email || "")
  }

  const handleCompleteBooking = async () => {
    try {
      const selectedServicesList = Object.entries(selectedServices).map(([serviceId, qty]) => {
        const categoryServices = servicesByCategory[selectedCategory] || []
        const service = categoryServices.find((s) => String(s.id) === String(serviceId))

        return {
          id: String(serviceId), // Ensure ID is a string
          name: service?.name || "Unknown Service",
          price: Number.parseFloat(service?.price) || 0,
          quantity: qty,
        }
      })

      const totalPrice = selectedServicesList.reduce((sum, s) => {
        const servicePrice = Number.parseFloat(s.price) || 0
        const qty = Number.parseInt(s.quantity) || 1
        return sum + servicePrice * qty
      }, 0)

      const serviceNames = selectedServicesList.map((s) => `${s.name} (x${s.quantity})`).join(", ")

      const formattedTime = formatTime(selectedTime)
      const paymentMethodName = PAYMENT_METHODS.find((p) => p.id === selectedPayment)?.name || "Cash"

      const appointmentData = {
        order_number: generateOrderNumber(),
        user_id: selectedClientId || null, // Use selectedClientId
        client_name: bookingClientName.trim(),
        client_phone: bookingClientPhone.trim(),
        client_email: bookingClientEmail.trim(),
        appointment_date: selectedDate,
        appointment_time: formattedTime,
        payment_method: paymentMethodName,
        status: "pending",
        notes: `Payment Method: ${paymentMethodName}`,
        total_amount: totalPrice > 0 ? totalPrice : 0,
        services: selectedServicesList, // Save with name and price
        stylist: "Unassigned",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      console.log("[BOOKING] Appointment data:", appointmentData)

      const { data, error } = await supabase.from("appointments").insert([appointmentData]).select()

      if (error) {
        console.error("[BOOKING] Insert error:", error)
        Alert.alert("Error", "Failed to create booking")
      } else {
        setSuccessBookingData({
          name: bookingClientName,
          date: selectedDate,
          time: formattedTime,
          services: serviceNames,
          total: totalPrice,
          paymentMethod: paymentMethodName,
        })
        setSuccessModalVisible(true)
        setBookingWizardVisible(false)

        // Reset form states
        setSelectedCategory(null)
        setSelectedServices({})
        setSelectedDate(new Date().toISOString().split("T")[0])
        setSelectedTime("09:00")
        setSelectedPayment("cash")
        setBookingClientName("")
        setBookingClientPhone("")
        setBookingClientEmail("")
        setSelectedClientId(null)
        setWizardStep(1)

        await loadAppointments()
      }
    } catch (err) {
      console.error("[BOOKING] Error:", err)
      Alert.alert("Error", "An error occurred while creating the booking")
    }
  }

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentMonth)
    const firstDay = getFirstDayOfMonth(currentMonth)
    const days = []

    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }

    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i)
    }

    return days
  }

  const isDateOccupied = (day) => {
    // Only check if date is in the past
    if (!day) return false
    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    const selectedDateObj = new Date(dateStr)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return selectedDateObj < today
  }

  const timeSlots = [
    "10:00 AM",
    "10:05 AM",
    "10:10 AM",
    "10:15 AM",
    "10:20 AM",
    "10:25 AM",
    "10:30 AM",
    "10:35 AM",
    "10:40 AM",
    "10:45 AM",
    "10:50 AM",
    "10:55 AM",
    "11:00 AM",
    "11:05 AM",
    "11:10 AM",
    "11:15 AM",
    "11:20 AM",
    "11:25 AM",
    "11:30 AM",
    "11:35 AM",
    "11:40 AM",
    "11:45 AM",
    "11:50 AM",
    "11:55 AM",
    "12:00 PM",
    "12:05 PM",
    "12:10 PM",
    "12:15 PM",
    "12:20 PM",
    "12:25 PM",
    "12:30 PM",
    "12:35 PM",
    "12:40 PM",
    "12:45 PM",
    "12:50 PM",
    "12:55 PM",
    "1:00 PM",
    "1:05 PM",
    "1:10 PM",
    "1:15 PM",
    "1:20 PM",
    "1:25 PM",
    "1:30 PM",
    "1:35 PM",
    "1:40 PM",
    "1:45 PM",
    "1:50 PM",
    "1:55 PM",
    "2:00 PM",
    "2:05 PM",
    "2:10 PM",
    "2:15 PM",
    "2:20 PM",
    "2:25 PM",
    "2:30 PM",
    "2:35 PM",
    "2:40 PM",
    "2:45 PM",
    "2:50 PM",
    "2:55 PM",
    "3:00 PM",
    "3:05 PM",
    "3:10 PM",
    "3:15 PM",
    "3:20 PM",
    "3:25 PM",
    "3:30 PM",
    "3:35 PM",
    "3:40 PM",
    "3:45 PM",
    "3:50 PM",
    "3:55 PM",
    "4:00 PM",
    "4:05 PM",
    "4:10 PM",
    "4:15 PM",
    "4:20 PM",
    "4:25 PM",
    "4:30 PM",
    "4:35 PM",
    "4:40 PM",
    "4:45 PM",
    "4:50 PM",
    "4:55 PM",
    "5:00 PM",
    "5:05 PM",
    "5:10 PM",
    "5:15 PM",
    "5:20 PM",
    "5:25 PM",
    "5:30 PM",
    "5:35 PM",
    "5:40 PM",
    "5:45 PM",
    "5:50 PM",
    "5:55 PM",
    "6:00 PM",
    "6:05 PM",
    "6:10 PM",
    "6:15 PM",
    "6:20 PM",
    "6:25 PM",
    "6:30 PM",
    "6:35 PM",
    "6:40 PM",
    "6:45 PM",
    "6:50 PM",
    "6:55 PM",
    "7:00 PM",
  ]

  const isTimeSlotOccupied = (time) => {
    if (!selectedDate) return false
    return appointments.some(
      (apt) =>
        apt[COLUMN_MAPPING.date] === selectedDate &&
        apt[COLUMN_MAPPING.time] === time &&
        apt[COLUMN_MAPPING.status] !== "cancelled",
    )
  }

  const handleServiceQuantity = (serviceId, change) => {
    const currentQty = selectedServices[serviceId] || 0
    const newQty = Math.max(0, currentQty + change)

    if (newQty === 0) {
      const updated = { ...selectedServices }
      delete updated[serviceId]
      setSelectedServices(updated)
    } else {
      setSelectedServices({ ...selectedServices, [serviceId]: newQty })
    }
  }

  const getServiceById = (serviceId) => {
    // Now handles both string and numeric IDs properly
    const id = String(serviceId).trim()
    for (const category in servicesByCategory) {
      const service = servicesByCategory[category].find((s) => {
        const sId = String(s.id).trim()
        return sId === id
      })
      if (service) return service
    }
    return null
  }

  const calculateTotalPrice = () => {
    return Object.entries(selectedServices).reduce((sum, [serviceId, qty]) => {
      const service = getServiceById(serviceId)
      return sum + (service?.price || 0) * qty
    }, 0)
  }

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
              <Text style={styles.headerTitle}>Scheduling</Text>
            </View>

            <TouchableOpacity style={styles.hamburgerButton} onPress={toggleMenu}>
              <View style={styles.hamburgerLine} />
              <View style={styles.hamburgerLine} />
              <View style={styles.hamburgerLine} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Status Filter */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          {statusFilters.map((status) => (
            <TouchableOpacity
              key={status}
              style={[styles.filterChip, filterStatus === status && styles.filterChipActive]}
              onPress={() => setFilterStatus(status)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterChipText, filterStatus === status && styles.filterChipTextActive]}>
                {status}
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#db2777"]} />}
      >
        <View style={styles.contentContainer}>
          <TouchableOpacity style={styles.addAppointmentButton} onPress={openBookingWizard} activeOpacity={0.7}>
            <Ionicons name="add-circle" size={20} color="#fff" />
            <Text style={styles.addAppointmentButtonText}>+ Add Appointment</Text>
          </TouchableOpacity>

          {/* Stats Section */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{appointments.length}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: "#f59e0b" }]}>
                {appointments.filter((a) => a[COLUMN_MAPPING.status]?.toLowerCase() === "pending").length}
              </Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: "#2563eb" }]}>
                {appointments.filter((a) => a[COLUMN_MAPPING.status]?.toLowerCase() === "confirmed").length}
              </Text>
              <Text style={styles.statLabel}>Confirmed</Text>
            </View>
          </View>

          {/* Appointments List */}
          <View style={styles.appointmentsSection}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#db2777" />
                <Text style={styles.loadingText}>Loading appointments...</Text>
              </View>
            ) : filteredAppointments.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="calendar-outline" size={64} color="#d1d5db" />
                <Text style={styles.emptyText}>No appointments found</Text>
                <Text style={styles.emptySubtext}>
                  {filterStatus === "All" ? "Add your first appointment" : `No ${filterStatus} appointments`}
                </Text>
              </View>
            ) : (
              filteredAppointments.map((appointment) => {
                const statusColor = getStatusColor(appointment[COLUMN_MAPPING.status])
                const currentStatus = appointment[COLUMN_MAPPING.status]?.toLowerCase()
                const appointmentProductsList = appointmentProducts[appointment[COLUMN_MAPPING.id]] || []

                return (
                  <View key={appointment[COLUMN_MAPPING.id]} style={styles.appointmentCard}>
                    <View style={styles.appointmentCardHeader}>
                      <View style={styles.appointmentCardLeft}>
                        <View style={[styles.iconCircle, { backgroundColor: statusColor + "20" }]}>
                          <Ionicons
                            name={getServiceIcon(appointment[COLUMN_MAPPING.service])}
                            size={24}
                            color={statusColor}
                          />
                        </View>
                        <View style={styles.appointmentInfo}>
                          <Text style={styles.clientName}>{appointment[COLUMN_MAPPING.clientName]}</Text>
                          <Text style={styles.serviceText}>{appointment[COLUMN_MAPPING.service]}</Text>
                          <Text style={styles.amountText}>
                            ₱{Number.parseFloat(appointment[COLUMN_MAPPING.totalAmount] || 0).toFixed(2)}
                          </Text>
                        </View>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}>
                        <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                          {appointment[COLUMN_MAPPING.status]}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.appointmentCardBody}>
                      <View style={styles.appointmentDetail}>
                        <Ionicons name="calendar" size={16} color="#6b7280" />
                        <Text style={styles.detailText}>{formatDate(appointment[COLUMN_MAPPING.date])}</Text>
                      </View>
                      <View style={styles.appointmentDetail}>
                        <Ionicons name="time" size={16} color="#6b7280" />
                        <Text style={styles.detailText}>{formatTime(appointment[COLUMN_MAPPING.time])}</Text>
                      </View>
                      <View style={styles.appointmentDetail}>
                        <Ionicons name="call" size={16} color="#6b7280" />
                        <Text style={styles.detailText}>{appointment[COLUMN_MAPPING.clientPhone]}</Text>
                      </View>
                      <View style={styles.appointmentDetail}>
                        <Ionicons name="cash" size={16} color="#6b7280" />
                        <Text style={styles.detailText}>{appointment.price || "₱0.00"}</Text>
                      </View>

                      {appointmentProductsList.length > 0 && (
                        <View style={styles.appointmentDetail}>
                          <Ionicons name="cube" size={16} color="#6b7280" />
                          <Text style={styles.detailText}>{appointmentProductsList.length} product(s) assigned</Text>
                        </View>
                      )}
                    </View>

                    {appointment[COLUMN_MAPPING.notes] && (
                      <View style={styles.notesSection}>
                        <Ionicons name="document-text-outline" size={16} color="#6b7280" />
                        <Text style={styles.notesText}>{appointment[COLUMN_MAPPING.notes]}</Text>
                      </View>
                    )}

                    {appointment.services && Array.isArray(appointment.services) && appointment.services.length > 0 && (
                      <View style={styles.servicesSection}>
                        <Text style={styles.detailsLabel}>Services:</Text>
                        {appointment.services.map((service, index) => (
                          <View key={index} style={styles.serviceRow}>
                            <Text style={styles.serviceRowName}>
                              {typeof service === "object" ? service.name || "Unknown Service" : service}
                            </Text>
                            <Text style={styles.serviceRowPrice}>
                              ₱
                              {typeof service === "object" && typeof service.price === "number"
                                ? service.price.toFixed(2)
                                : "0.00"}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {appointment.total_amount > 0 && (
                      <View style={styles.totalAmountRow}>
                        <Text style={styles.totalAmountLabel}>Total Amount:</Text>
                        <Text style={styles.totalAmountValue}>₱{appointment.total_amount.toFixed(2)}</Text>
                      </View>
                    )}

                    {appointmentProductsList.length > 0 && (
                      <View style={styles.productsListSection}>
                        <Text style={styles.productsListTitle}>Products Used:</Text>
                        {appointmentProductsList.map((product, idx) => (
                          <View key={idx} style={styles.productItemMini}>
                            <Text style={styles.productItemName}>• {product.inventory?.name || "Unknown"}</Text>
                            <Text style={styles.productItemQty}>
                              {product.quantity_used} {product.inventory?.unit || "unit"}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {(currentStatus === "pending" || currentStatus === "confirmed") && (
                      <TouchableOpacity
                        style={styles.manageProductsButton}
                        onPress={() => openProductModal(appointment)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="cube-outline" size={18} color="#db1777" />
                        <Text style={styles.manageProductsButtonText}>
                          {appointmentProductsList.length > 0 ? "Edit Products" : "Add Products"}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Action Buttons */}
                    <View style={styles.actionButtonsContainer}>
                      {currentStatus === "pending" && (
                        <>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.confirmBtn]}
                            onPress={() => handleStatusUpdate(appointment, "confirmed")}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="checkmark-circle" size={18} color="#fff" />
                            <Text style={styles.actionBtnText}>Confirm</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.cancelBtn]}
                            onPress={() => handleCancel(appointment)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="close-circle" size={18} color="#fff" />
                            <Text style={styles.actionBtnText}>Cancel</Text>
                          </TouchableOpacity>
                        </>
                      )}

                      {currentStatus === "confirmed" && (
                        <>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.completeBtn]}
                            onPress={() => handleStatusUpdate(appointment, "completed")}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="checkmark-done-circle" size={18} color="#fff" />
                            <Text style={styles.actionBtnText}>Complete</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.cancelBtn]}
                            onPress={() => handleCancel(appointment)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="close-circle" size={18} color="#fff" />
                            <Text style={styles.actionBtnText}>Cancel</Text>
                          </TouchableOpacity>
                        </>
                      )}

                      {(currentStatus === "completed" || currentStatus === "cancelled") && (
                        <View style={styles.finalStatusMessage}>
                          <Ionicons
                            name={currentStatus === "completed" ? "checkmark-circle" : "close-circle"}
                            size={20}
                            color={currentStatus === "completed" ? "#16a34a" : "#dc2626"}
                          />
                          <Text
                            style={[
                              styles.finalStatusText,
                              {
                                color: currentStatus === "completed" ? "#16a34a" : "#dc2626",
                              },
                            ]}
                          >
                            {currentStatus === "completed" ? "Appointment completed" : "Appointment cancelled"}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                )
              })
            )}
          </View>
        </View>
      </ScrollView>

      {menuVisible && <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={closeMenu} />}

      <Animated.View style={[styles.sideMenu, { transform: [{ translateX: menuAnim }] }]}>
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>Menu</Text>
        </View>

        <View style={styles.menuItems}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              closeMenu()
              onBack()
            }}
          >
            <Ionicons name="arrow-back-outline" size={20} color="#1f2937" style={{ marginRight: 12 }} />
            <Text style={styles.menuItemText}>BACK TO DASHBOARD</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={closeMenu}>
            <Ionicons name="calendar-outline" size={20} color="#db2777" style={{ marginRight: 12 }} />
            <Text style={[styles.menuItemText, { color: "#db2777" }]}>SCHEDULING</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={closeModal}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContainer}>
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={closeModal} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editMode ? "Edit Appointment" : "New Appointment"}</Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Client Name *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData[COLUMN_MAPPING.clientName]}
                  onChangeText={(text) => setFormData({ ...formData, [COLUMN_MAPPING.clientName]: text })}
                  placeholder="Enter client name"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Client Phone *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData[COLUMN_MAPPING.clientPhone]}
                  onChangeText={(text) => setFormData({ ...formData, [COLUMN_MAPPING.clientPhone]: text })}
                  placeholder="Enter phone number"
                  placeholderTextColor="#9ca3af"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Service *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {/* This needs to be populated from servicesByCategory */}
                  {Object.values(servicesByCategory)
                    .flat()
                    .map((service) => (
                      <TouchableOpacity
                        key={service.id}
                        style={[
                          styles.serviceOption,
                          formData[COLUMN_MAPPING.service] === service.name && styles.serviceOptionActive, // Compare with service name
                        ]}
                        onPress={() => setFormData({ ...formData, [COLUMN_MAPPING.service]: service.name })}
                      >
                        <Text
                          style={[
                            styles.serviceOptionText,
                            formData[COLUMN_MAPPING.service] === service.name && styles.serviceOptionTextActive,
                          ]}
                        >
                          {service.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Date *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData[COLUMN_MAPPING.date]}
                  onChangeText={(text) => setFormData({ ...formData, [COLUMN_MAPPING.date]: text })}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Time *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData[COLUMN_MAPPING.time]}
                  onChangeText={(text) => setFormData({ ...formData, [COLUMN_MAPPING.time]: text })}
                  placeholder="HH:MM (24-hour format)"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Status *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {statuses.map(
                    (
                      status, // Use lowercase statuses
                    ) => (
                      <TouchableOpacity
                        key={status}
                        style={[
                          styles.statusOption,
                          formData[COLUMN_MAPPING.status].toLowerCase() === status && styles.statusOptionActive, // Compare lowercase
                          { borderColor: getStatusColor(status) },
                        ]}
                        onPress={() => setFormData({ ...formData, [COLUMN_MAPPING.status]: status })}
                      >
                        <Text
                          style={[
                            styles.statusOptionText,
                            formData[COLUMN_MAPPING.status].toLowerCase() === status && {
                              color: getStatusColor(status),
                            }, // Compare lowercase
                          ]}
                        >
                          {status}
                        </Text>
                      </TouchableOpacity>
                    ),
                  )}
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={formData[COLUMN_MAPPING.notes]}
                  onChangeText={(text) => setFormData({ ...formData, [COLUMN_MAPPING.notes]: text })}
                  placeholder="Add any notes..."
                  placeholderTextColor="#9ca3af"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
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
                <Text style={styles.saveButtonText}>{editMode ? "Update" : "Add"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Product Management Modal */}
      <Modal visible={productModalVisible} animationType="slide" transparent={true} onRequestClose={closeProductModal}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContainer}>
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={closeProductModal} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage Products</Text>
              <TouchableOpacity onPress={closeProductModal}>
                <Ionicons name="close" size={24} color="#1f2937" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.productModalDescription}>
                Select products that will be used for this appointment. Inventory will be automatically deducted when
                the appointment is completed.
              </Text>

              <View style={styles.productsFormContainer}>
                {selectedProducts.map((product, index) => (
                  <View key={index} style={styles.productFormRow}>
                    <View style={styles.productSelectContainer}>
                      <Text style={styles.productSelectLabel}>Product:</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.productPickerScroll}>
                        {inventory.map((item) => (
                          <TouchableOpacity
                            key={item.id}
                            style={[
                              styles.productPickerOption,
                              product.product_id === item.id && styles.productPickerOptionActive,
                            ]}
                            onPress={() => handleProductChange(index, "product_id", item.id)}
                          >
                            <Text
                              style={[
                                styles.productPickerOptionText,
                                product.product_id === item.id && styles.productPickerOptionTextActive,
                              ]}
                            >
                              {item.name} ({item.quantity} {item.unit})
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>

                    <View style={styles.quantityRow}>
                      <View style={styles.quantityInputContainer}>
                        <Text style={styles.quantityLabel}>Quantity:</Text>
                        <TextInput
                          style={styles.quantityInput}
                          value={String(product.quantity_used)}
                          onChangeText={(text) => handleProductChange(index, "quantity_used", text)}
                          keyboardType="numeric"
                          placeholder="Qty"
                          placeholderTextColor="#9ca3af"
                        />
                      </View>

                      <TouchableOpacity
                        style={styles.removeProductButton}
                        onPress={() => handleRemoveProduct(index)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash-outline" size={20} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                <TouchableOpacity style={styles.addProductButton} onPress={handleAddProduct} activeOpacity={0.7}>
                  <Ionicons name="add-circle-outline" size={20} color="#db2777" />
                  <Text style={styles.addProductButtonText}>Add Product</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={closeProductModal}
                activeOpacity={0.7}
                disabled={updatingProducts}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveProducts}
                activeOpacity={0.7}
                disabled={updatingProducts}
              >
                {updatingProducts ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="save-outline" size={18} color="#fff" />
                    <Text style={styles.saveButtonText}>Save Products</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={bookingWizardVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={closeBookingWizard}
      >
        <SafeAreaView style={styles.wizardContainer}>
          {/* Wizard Header */}
          <View style={styles.wizardHeader}>
            <Text style={styles.wizardTitle}>
              {wizardStep === 1 && "Select Service Category"}
              {wizardStep === 2 && "Choose Services"}
              {wizardStep === 3 && "Select Date & Time"}
              {wizardStep === 4 && "Payment Method"}
              {wizardStep === 5 && "Your Information"}
              {wizardStep === 6 && "Booking Summary"}
            </Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${(wizardStep / 6) * 100}%` }]} />
            </View>
            <View style={styles.stepIndicator}>
              {[1, 2, 3, 4, 5, 6].map((step) => (
                <View
                  key={step}
                  style={[
                    styles.stepDot,
                    step < wizardStep && styles.stepDotCompleted,
                    step === wizardStep && styles.stepDotActive,
                  ]}
                />
              ))}
            </View>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Step 1: Category Selection */}
            {wizardStep === 1 && (
              <View style={styles.categoryGrid}>
                {loadingServices ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#db2777" />
                    <Text style={styles.loadingText}>Loading categories...</Text>
                  </View>
                ) : (
                  serviceCategories.map((category) => (
                    <TouchableOpacity
                      key={category.id}
                      style={[styles.categoryCard, selectedCategory === category.id && styles.categoryCardActive]}
                      onPress={() => setSelectedCategory(category.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.categoryIcon}>{category.icon || "✨"}</Text>
                      <Text
                        style={[styles.categoryName, selectedCategory === category.id && styles.categoryNameActive]}
                      >
                        {category.name}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            {/* Step 2: Service Selection */}
            {wizardStep === 2 && selectedCategory && (
              <View style={styles.serviceList}>
                {(servicesByCategory[selectedCategory] || []).map((service) => (
                  <View
                    key={service.id}
                    style={[styles.serviceCard, selectedServices[service.id] && styles.serviceCardActive]}
                  >
                    <View style={styles.serviceInfo}>
                      <Text style={styles.serviceName}>{service.name}</Text>
                      <Text style={styles.servicePrice}>₱{service.price}</Text>
                    </View>
                    <View style={styles.quantityControl}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => handleServiceQuantity(service.id, -1)}
                      >
                        <Text style={styles.quantityButtonText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.quantityDisplay}>{selectedServices[service.id] || 0}</Text>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => handleServiceQuantity(service.id, 1)}
                      >
                        <Text style={styles.quantityButtonText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Step 3: Calendar & Time Selection */}
            {wizardStep === 3 && (
              <View style={styles.calendarContainer}>
                {/* Month Navigation */}
                <View style={styles.monthNavigation}>
                  <TouchableOpacity
                    style={styles.navButton}
                    onPress={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                  >
                    <Ionicons name="chevron-back" size={24} color="#db2777" />
                  </TouchableOpacity>
                  <Text style={styles.monthText}>
                    {currentMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </Text>
                  <TouchableOpacity
                    style={styles.navButton}
                    onPress={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                  >
                    <Ionicons name="chevron-forward" size={24} color="#db2777" />
                  </TouchableOpacity>
                </View>

                {/* Calendar Grid */}
                <View style={styles.calendarGrid}>
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <View key={day} style={styles.dayHeader}>
                      <Text style={styles.dayHeaderText}>{day}</Text>
                    </View>
                  ))}
                  {generateCalendarDays().map((day, index) => {
                    const dateStr = day
                      ? `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                      : null
                    const isSelected = selectedDate === dateStr
                    const isPastDate = isDateOccupied(day)

                    return (
                      <TouchableOpacity
                        key={index}
                        style={[
                          styles.dayCell,
                          !day && styles.dayCellEmpty,
                          day && !isPastDate && styles.dayCellAvailable,
                          isSelected && styles.dayCellSelected,
                          isPastDate && !isSelected && styles.dayCellOccupied,
                        ]}
                        onPress={() => day && !isPastDate && setSelectedDate(dateStr)}
                        disabled={!day || isPastDate}
                      >
                        {day && (
                          <Text
                            style={[
                              styles.dayCellText,
                              isSelected && styles.dayCellSelectedText,
                              isPastDate && styles.dayCellOccupiedText,
                            ]}
                          >
                            {day}
                          </Text>
                        )}
                      </TouchableOpacity>
                    )
                  })}
                </View>

                {/* Time Slots - Digital Scrollable Picker */}
                {selectedDate && (
                  <View style={styles.timeSlotContainer}>
                    <Text style={styles.timeSlotLabel}>Select Time:</Text>
                    <ScrollView
                      style={styles.timeSlotScroll}
                      nestedScrollEnabled={true}
                      showsVerticalScrollIndicator={true}
                      scrollEventThrottle={16}
                    >
                      <View style={styles.timeSlotList}>
                        {timeSlots.map((time) => {
                          const isOccupied = isTimeSlotOccupied(time)
                          const isSelected = selectedTime === time

                          return (
                            <TouchableOpacity
                              key={time}
                              style={[
                                styles.timeSlotItem,
                                isSelected && styles.timeSlotItemSelected,
                                isOccupied && styles.timeSlotItemOccupied,
                              ]}
                              onPress={() => !isOccupied && setSelectedTime(time)}
                              disabled={isOccupied}
                            >
                              <Text
                                style={[
                                  styles.timeSlotItemText,
                                  isSelected && styles.timeSlotItemTextSelected,
                                  isOccupied && styles.timeSlotItemTextOccupied,
                                ]}
                              >
                                {time}
                              </Text>
                            </TouchableOpacity>
                          )
                        })}
                      </View>
                    </ScrollView>
                  </View>
                )}
              </View>
            )}

            {/* Step 4: Payment Method */}
            {wizardStep === 4 && (
              <View style={styles.paymentContainer}>
                {PAYMENT_METHODS.map((method) => (
                  <TouchableOpacity
                    key={method.id}
                    style={[styles.paymentMethodCard, selectedPayment === method.id && styles.paymentMethodCardActive]}
                    onPress={() => setSelectedPayment(method.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.paymentMethodIcon}>{method.icon}</Text>
                    <View style={styles.paymentMethodInfo}>
                      <Text style={styles.paymentMethodName}>{method.name}</Text>
                      <Text style={styles.paymentMethodDesc}>{method.desc}</Text>
                    </View>
                    <View style={[styles.radioButton, selectedPayment === method.id && styles.radioButtonActive]}>
                      {selectedPayment === method.id && <View style={styles.radioButtonInner} />}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Step 5: Client Information with Client Selection */}
            {wizardStep === 5 && (
              <View style={styles.paymentContainer}>
                <View style={styles.clientSelectionSection}>
                  <Text style={styles.clientSelectionTitle}>Select Existing Client</Text>
                  <Text style={styles.clientSelectionSubtitle}>Click on a client to auto-fill their information</Text>

                  {loadingClients ? ( // Use loadingClients
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color="#db2777" />
                      <Text style={styles.loadingText}>Loading clients...</Text>
                    </View>
                  ) : clients.length === 0 ? (
                    <View style={styles.emptyClientsContainer}>
                      <Ionicons name="people-outline" size={48} color="#d1d5db" />
                      <Text style={styles.emptyClientsText}>No clients found</Text>
                    </View>
                  ) : (
                    <ScrollView
                      style={styles.clientsList}
                      showsVerticalScrollIndicator={false}
                      nestedScrollEnabled={true}
                    >
                      {clients.map((client) => (
                        <TouchableOpacity
                          key={client.id}
                          style={[styles.clientCard, selectedClientId === client.id && styles.clientCardSelected]}
                          onPress={() => handleSelectClient(client)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.clientCardContent}>
                            <View
                              style={[
                                styles.clientAvatar,
                                selectedClientId === client.id && styles.clientAvatarSelected,
                              ]}
                            >
                              <Text style={styles.clientAvatarText}>{client.name?.charAt(0).toUpperCase() || "U"}</Text>
                            </View>
                            <View style={styles.clientInfo}>
                              <Text style={styles.clientCardName}>{client.name || "N/A"}</Text>
                              <Text style={styles.clientCardEmail}>{client.email || "N/A"}</Text>
                              <Text style={styles.clientCardPhone}>{client.contact_number || "N/A"}</Text>
                            </View>
                            {selectedClientId === client.id && (
                              <View style={styles.clientCheckmark}>
                                <Ionicons name="checkmark-circle" size={24} color="#db2777" />
                              </View>
                            )}
                          </View>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>

                <View style={styles.dividerWithText}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>OR</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Manual Entry Section */}
                <View style={styles.manualEntrySection}>
                  <Text style={styles.manualEntryTitle}>Enter Information Manually</Text>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Full Name *</Text>
                    <TextInput
                      style={styles.textInput}
                      value={bookingClientName}
                      onChangeText={setBookingClientName}
                      placeholder="Enter your full name"
                      placeholderTextColor="#9ca3af"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Phone Number *</Text>
                    <TextInput
                      style={styles.textInput}
                      value={bookingClientPhone}
                      onChangeText={setBookingClientPhone}
                      placeholder="Enter your phone number"
                      placeholderTextColor="#9ca3af"
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Email (Optional)</Text>
                    <TextInput
                      style={styles.textInput}
                      value={bookingClientEmail}
                      onChangeText={setBookingClientEmail}
                      placeholder="Enter your email"
                      placeholderTextColor="#9ca3af"
                      keyboardType="email-address"
                    />
                  </View>
                </View>
              </View>
            )}

            {/* Step 6: Booking Summary */}
            {wizardStep === 6 && (
              <View style={styles.summaryContainer}>
                <View style={styles.summaryCard}>
                  <View style={styles.summarySection}>
                    <Text style={styles.summaryLabel}>Client Information</Text>
                    <Text style={styles.summaryValue}>{bookingClientName}</Text>
                    <Text style={styles.summaryValue}>{bookingClientPhone}</Text>
                    {bookingClientEmail && <Text style={styles.summaryValue}>{bookingClientEmail}</Text>}
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summarySection}>
                    <Text style={styles.summaryLabel}>Appointment Details</Text>
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryItemName}>Date:</Text>
                      <Text style={styles.summaryItemPrice}>{formatDate(selectedDate)}</Text>
                    </View>
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryItemName}>Time:</Text>
                      <Text style={styles.summaryItemPrice}>{selectedTime}</Text>
                    </View>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summarySection}>
                    <Text style={styles.summaryLabel}>Services</Text>
                    {Object.entries(selectedServices).map(([serviceId, qty]) => {
                      const service = getServiceById(serviceId)
                      return (
                        <View key={serviceId} style={styles.summaryItem}>
                          <Text style={styles.summaryItemName}>
                            {service?.name} x{qty}
                          </Text>
                          <Text style={styles.summaryItemPrice}>₱{(service?.price || 0) * qty}</Text>
                        </View>
                      )
                    })}
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summarySection}>
                    <Text style={styles.summaryLabel}>Payment Method</Text>
                    <Text style={styles.summaryValue}>
                      {PAYMENT_METHODS.find((p) => p.id === selectedPayment)?.name}
                    </Text>
                  </View>

                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total Amount:</Text>
                    <Text style={styles.totalPrice}>₱{calculateTotalPrice()}</Text>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Wizard Footer */}
          <View style={styles.wizardFooter}>
            {wizardStep > 1 && (
              <TouchableOpacity
                style={[styles.wizardButton, styles.wizardBackButton]}
                onPress={handleWizardBack}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-back" size={20} color="#6b7280" />
                <Text style={styles.wizardBackButtonText}>Back</Text>
              </TouchableOpacity>
            )}

            {wizardStep < 6 ? (
              <TouchableOpacity
                style={[styles.wizardButton, styles.wizardNextButton, wizardStep === 1 && { flex: 1 }]}
                onPress={handleWizardNext}
                activeOpacity={0.7}
              >
                <Text style={styles.wizardNextButtonText}>Next</Text>
                <Ionicons name="chevron-forward" size={20} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.wizardButton, styles.wizardCompleteButton]}
                onPress={handleCompleteBooking}
                activeOpacity={0.7}
              >
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.wizardCompleteButtonText}>Complete Booking</Text>
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={successModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setSuccessModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.successModalContent}>
              <Text style={styles.successIcon}>✅</Text>
              <Text style={styles.successTitle}>Booking Confirmed!</Text>
              <Text style={styles.successMessage}>
                Your appointment has been successfully booked. We'll send you a confirmation shortly.
              </Text>

              {successBookingData && (
                <View style={styles.successDetails}>
                  <View style={styles.successDetailRow}>
                    <Text style={styles.successDetailLabel}>Name:</Text>
                    <Text style={styles.successDetailValue}>{successBookingData.name}</Text>
                  </View>
                  <View style={styles.successDetailRow}>
                    <Text style={styles.successDetailLabel}>Date:</Text>
                    <Text style={styles.successDetailValue}>{formatDate(successBookingData.date)}</Text>
                  </View>
                  <View style={styles.successDetailRow}>
                    <Text style={styles.successDetailLabel}>Time:</Text>
                    <Text style={styles.successDetailValue}>{successBookingData.time}</Text>
                  </View>
                  <View style={styles.successDetailRow}>
                    <Text style={styles.successDetailLabel}>Total:</Text>
                    <Text style={styles.successDetailValue}>₱{successBookingData.total}</Text>
                  </View>
                  <View style={styles.successDetailRow}>
                    <Text style={styles.successDetailLabel}>Payment:</Text>
                    <Text style={styles.successDetailValue}>{successBookingData.paymentMethod}</Text>
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[styles.wizardButton, styles.wizardCompleteButton]}
                onPress={() => setSuccessModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.wizardCompleteButtonText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}
