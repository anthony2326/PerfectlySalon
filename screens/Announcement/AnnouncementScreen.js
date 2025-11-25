import { useState, useEffect } from "react"
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  Platform,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import DateTimePicker from "@react-native-community/datetimepicker"
import { announcementStyles as styles } from "./AnnouncementScreenStyles"
import supabase from "../../utils/supabase" // Using your existing supabase config

export default function AnnouncementScreen({ onBack }) {
  const [announcements, setAnnouncements] = useState([])
  const [modalVisible, setModalVisible] = useState(false)
  const [activeFilter, setActiveFilter] = useState("all")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    priority: "",
    author: "Admin Mobile",
    validUntil: "",
    highlight: "",
  })

  // Load announcements on mount
  useEffect(() => {
    loadAnnouncements()
  }, [])

  const loadAnnouncements = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) throw error

      setAnnouncements(data || [])
    } catch (err) {
      console.error("Error loading announcements:", err)
      setError("Failed to load announcements")
      Alert.alert("Error", "Failed to load announcements. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handlePublish = async () => {
    if (!formData.title.trim() || !formData.message.trim()) {
      Alert.alert("Error", "Please fill in all required fields")
      return
    }

    try {
      setLoading(true)
      setError(null)

      const newAnnouncement = {
        title: formData.title,
        message: formData.message,
        priority: formData.priority,
        author: formData.author,
        valid_until: formData.validUntil || null,
        highlight: formData.highlight || null,
      }

      const { data, error } = await supabase
        .from("announcements")
        .insert([newAnnouncement])
        .select()

      if (error) throw error

      setAnnouncements([data[0], ...announcements])
      setFormData({
        title: "",
        message: "",
        priority: "notices",
        author: "Admin",
        validUntil: "",
        highlight: "",
      })
      setModalVisible(false)
      Alert.alert("Success", "Announcement published successfully!")
    } catch (err) {
      console.error("Error publishing announcement:", err)
      setError("Failed to publish announcement")
      Alert.alert("Error", "Failed to publish announcement. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === "ios")
    if (selectedDate) {
      setSelectedDate(selectedDate)
      // Format date as YYYY-MM-DD
      const year = selectedDate.getFullYear()
      const month = String(selectedDate.getMonth() + 1).padStart(2, "0")
      const day = String(selectedDate.getDate()).padStart(2, "0")
      const formattedDate = `${year}-${month}-${day}`
      setFormData({ ...formData, validUntil: formattedDate })
    }
  }

  const handleDelete = (id) => {
    Alert.alert(
      "Delete Announcement",
      "Are you sure you want to delete this announcement?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true)
              setError(null)

              const { error } = await supabase
                .from("announcements")
                .delete()
                .eq("id", id)

              if (error) throw error

              setAnnouncements(announcements.filter((a) => a.id !== id))
              Alert.alert("Success", "Announcement deleted successfully!")
            } catch (err) {
              console.error("Error deleting announcement:", err)
              setError("Failed to delete announcement")
              Alert.alert("Error", "Failed to delete announcement. Please try again.")
            } finally {
              setLoading(false)
            }
          },
        },
      ]
    )
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "promotions":
        return "#db2777"
      case "events":
        return "#10b981"
      case "notices":
        return "#ef4444"
      default:
        return "#6b7280"
    }
  }

  const filteredAnnouncements =
    activeFilter === "all"
      ? announcements
      : announcements.filter((a) => a.priority === activeFilter)

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Announcements</Text>
          <Text style={styles.headerSubtitle}>Publish and manage salon announcements</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#dc2626" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* New Announcement Button */}
      <View style={styles.topButtonContainer}>
        <TouchableOpacity
          style={styles.newAnnouncementButton}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.8}
          disabled={loading}
        >
          <Ionicons name="add-circle" size={20} color="#ffffff" />
          <Text style={styles.newAnnouncementButtonText}>New Announcement</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === "all" && styles.filterTabActive]}
            onPress={() => setActiveFilter("all")}
          >
            <Text style={[styles.filterTabText, activeFilter === "all" && styles.filterTabTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === "promotions" && styles.filterTabActive]}
            onPress={() => setActiveFilter("promotions")}
          >
            <Text
              style={[styles.filterTabText, activeFilter === "promotions" && styles.filterTabTextActive]}
            >
              Promotions
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === "events" && styles.filterTabActive]}
            onPress={() => setActiveFilter("events")}
          >
            <Text style={[styles.filterTabText, activeFilter === "events" && styles.filterTabTextActive]}>
              Events
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === "notices" && styles.filterTabActive]}
            onPress={() => setActiveFilter("notices")}
          >
            <Text style={[styles.filterTabText, activeFilter === "notices" && styles.filterTabTextActive]}>
              Notices
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Announcements List */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.contentContainer}>
          {loading && announcements.length === 0 ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color="#db2777" />
              <Text style={styles.emptyStateTitle}>Loading announcements...</Text>
            </View>
          ) : filteredAnnouncements.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="megaphone-outline" size={64} color="#d1d5db" />
              <Text style={styles.emptyStateTitle}>
                {activeFilter === "all" ? "No announcements yet" : `No ${activeFilter} found`}
              </Text>
              <Text style={styles.emptyStateText}>
                {activeFilter === "all"
                  ? "Create your first announcement to keep customers informed"
                  : "Try selecting a different category"}
              </Text>
            </View>
          ) : (
            filteredAnnouncements.map((announcement) => (
              <View
                key={announcement.id}
                style={[
                  styles.announcementCard,
                  { borderLeftColor: getPriorityColor(announcement.priority) },
                ]}
              >
                <View style={styles.announcementHeader}>
                  <View
                    style={[
                      styles.categoryBadge,
                      { backgroundColor: getPriorityColor(announcement.priority) },
                    ]}
                  >
                    <Text style={styles.categoryBadgeText}>
                      {announcement.priority.toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.postedDate}>
                    <Text style={styles.postedLabel}>POSTED</Text>
                    <Text style={styles.dateValue}>{formatDate(announcement.created_at)}</Text>
                  </View>
                </View>

                <Text style={styles.announcementTitle}>{announcement.title}</Text>
                <Text style={styles.announcementMessage}>{announcement.message}</Text>

                {announcement.valid_until && (
                  <View style={styles.validUntil}>
                    <Ionicons name="time-outline" size={14} color="#dc2626" />
                    <Text style={styles.validUntilText}>
                      Valid until {formatDate(announcement.valid_until)}
                    </Text>
                  </View>
                )}

                {announcement.highlight && (
                  <View style={styles.highlightBox}>
                    <Ionicons name="pricetag" size={16} color="#dc2626" />
                    <Text style={styles.highlightText}>{announcement.highlight}</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDelete(announcement.id)}
                  disabled={loading}
                >
                  <Ionicons name="trash-outline" size={16} color="#dc2626" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Create Announcement Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Announcement</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Title *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter announcement title"
                  placeholderTextColor="#9ca3af"
                  value={formData.title}
                  onChangeText={(text) => setFormData({ ...formData, title: text })}
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Message *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter announcement message"
                  placeholderTextColor="#9ca3af"
                  value={formData.message}
                  onChangeText={(text) => setFormData({ ...formData, message: text })}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Category</Text>
                <View style={styles.categoryButtons}>
                  <TouchableOpacity
                    style={[
                      styles.categoryButton,
                      formData.priority === "promotions" && {
                        backgroundColor: "#db2777",
                        borderColor: "#db2777",
                      },
                      { borderColor: "#db2777" },
                    ]}
                    onPress={() => setFormData({ ...formData, priority: "promotions" })}
                    disabled={loading}
                  >
                    <Text
                      style={[
                        styles.categoryButtonText,
                        formData.priority === "promotions" && { color: "#ffffff" },
                      ]}
                    >
                      Promotions
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.categoryButton,
                      formData.priority === "events" && {
                        backgroundColor: "#10b981",
                        borderColor: "#10b981",
                      },
                      { borderColor: "#10b981" },
                    ]}
                    onPress={() => setFormData({ ...formData, priority: "events" })}
                    disabled={loading}
                  >
                    <Text
                      style={[
                        styles.categoryButtonText,
                        formData.priority === "events" && { color: "#ffffff" },
                      ]}
                    >
                      Events
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.categoryButton,
                      formData.priority === "notices" && {
                        backgroundColor: "#ef4444",
                        borderColor: "#ef4444",
                      },
                      { borderColor: "#ef4444" },
                    ]}
                    onPress={() => setFormData({ ...formData, priority: "notices" })}
                    disabled={loading}
                  >
                    <Text
                      style={[
                        styles.categoryButtonText,
                        formData.priority === "notices" && { color: "#ffffff" },
                      ]}
                    >
                      Notices
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Valid Until (Optional)</Text>
                <TouchableOpacity
                  style={styles.datePickerButton}
                  onPress={() => setShowDatePicker(true)}
                  disabled={loading}
                >
                  <Ionicons name="calendar-outline" size={20} color="#6b7280" />
                  <Text style={styles.datePickerText}>
                    {formData.validUntil || "Select date"}
                  </Text>
                </TouchableOpacity>
                {formData.validUntil && (
                  <TouchableOpacity
                    style={styles.clearDateButton}
                    onPress={() => setFormData({ ...formData, validUntil: "" })}
                  >
                    <Text style={styles.clearDateText}>Clear date</Text>
                  </TouchableOpacity>
                )}
              </View>

              {showDatePicker && (
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={onDateChange}
                  minimumDate={new Date()}
                />
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Highlight Text (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., 20% OFF"
                  placeholderTextColor="#9ca3af"
                  value={formData.highlight}
                  onChangeText={(text) => setFormData({ ...formData, highlight: text })}
                  editable={!loading}
                />
              </View>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handlePublish}
                activeOpacity={0.8}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="paper-plane" size={18} color="#ffffff" />
                    <Text style={styles.submitButtonText}>Publish Announcement</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}