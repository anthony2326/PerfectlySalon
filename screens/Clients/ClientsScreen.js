import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { clientsStyles as styles, width } from "./ClientsScreenStyles";
import supabase from "../../utils/supabase";
import * as Crypto from 'expo-crypto';

export default function ClientsScreen({ onBack }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [bookingCounts, setBookingCounts] = useState({});
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuAnim] = useState(new Animated.Value(-width * 0.8));
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    email: "",
    username: "",
    password: "",
    name: "",
    contact_number: "",
    age: "",
  });

  useEffect(() => {
    loadClients();
    loadBookingCounts();

    const clientsChannel = supabase
      .channel("clients-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "users",
        },
        (payload) => {
          console.log("[CLIENTS] Real-time event:", payload);

          if (payload.eventType === "INSERT") {
            setClients((current) => [payload.new, ...current]);
          } else if (payload.eventType === "UPDATE") {
            setClients((current) =>
              current.map((client) =>
                client.id === payload.new.id ? payload.new : client
              )
            );
          } else if (payload.eventType === "DELETE") {
            setClients((current) =>
              current.filter((client) => client.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    const appointmentsChannel = supabase
      .channel("appointments-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "appointments",
        },
        () => {
          console.log("[CLIENTS] Appointments updated, refreshing counts...");
          loadBookingCounts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(clientsChannel);
      supabase.removeChannel(appointmentsChannel);
    };
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("[CLIENTS] Error loading clients:", error);
      } else {
        setClients(data || []);
      }
    } catch (err) {
      console.error("[CLIENTS] Exception:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadBookingCounts = async () => {
    try {
      const { data, error } = await supabase
        .from("appointments")
        .select("client_email, status");

      if (error) {
        console.error("[CLIENTS] Error loading booking counts:", error);
        return;
      }

      const counts = {};
      data.forEach((appointment) => {
        const email = appointment.client_email;
        if (!counts[email]) {
          counts[email] = 0;
        }
        if (appointment.status === "completed") {
          counts[email]++;
        }
      });

      setBookingCounts(counts);
    } catch (err) {
      console.error("[CLIENTS] Exception loading booking counts:", err);
    }
  };

  const handleBlockUser = async (userId, currentBlockStatus, clientName) => {
    Alert.alert(
      `${currentBlockStatus ? "Unblock" : "Block"} User`,
      `Are you sure you want to ${
        currentBlockStatus ? "unblock" : "block"
      } ${clientName}? ${
        currentBlockStatus
          ? "They will be able to login again."
          : "They will not be able to login to the app."
      }`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: currentBlockStatus ? "Unblock" : "Block",
          style: currentBlockStatus ? "default" : "destructive",
          onPress: async () => {
            try {
              const newBlockStatus = !currentBlockStatus;

              const { data, error } = await supabase
                .from("users")
                .update({ is_blocked: newBlockStatus })
                .eq("id", userId);

              if (error) {
                console.error(
                  `[CLIENTS] Error ${
                    newBlockStatus ? "blocking" : "unblocking"
                  } user:`,
                  error
                );
                Alert.alert(
                  "Error",
                  `Failed to ${
                    newBlockStatus ? "block" : "unblock"
                  } user. Please try again.`
                );
              } else {
                console.log(
                  `[CLIENTS] User ${
                    newBlockStatus ? "blocked" : "unblocked"
                  } successfully`
                );
                Alert.alert(
                  "Success",
                  `${clientName} has been ${
                    newBlockStatus ? "blocked" : "unblocked"
                  } successfully${
                    newBlockStatus ? " and can no longer login" : ""
                  }.`
                );
                loadClients();
              }
            } catch (err) {
              console.error("[CLIENTS] Exception:", err);
              Alert.alert("Error", "An error occurred. Please try again.");
            }
          },
        },
      ]
    );
  };

  const validateForm = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const usernameRegex = /^[a-zA-Z0-9_]{3,50}$/;

    if (!formData.email || !emailRegex.test(formData.email)) {
      Alert.alert("Validation Error", "Please enter a valid email address.");
      return false;
    }

    if (!formData.username || !usernameRegex.test(formData.username)) {
      Alert.alert(
        "Validation Error",
        "Username must be 3-50 characters and contain only letters, numbers, and underscores."
      );
      return false;
    }

    if (!formData.password || formData.password.length < 6) {
      Alert.alert(
        "Validation Error",
        "Password must be at least 6 characters long."
      );
      return false;
    }

    if (!formData.name || formData.name.trim().length < 2) {
      Alert.alert(
        "Validation Error",
        "Please enter a valid name (at least 2 characters)."
      );
      return false;
    }

    if (!formData.contact_number || formData.contact_number.length < 10) {
      Alert.alert(
        "Validation Error",
        "Please enter a valid contact number (at least 10 digits)."
      );
      return false;
    }

    const age = parseInt(formData.age);
    if (!formData.age || isNaN(age) || age < 13 || age > 120) {
      Alert.alert("Validation Error", "Age must be between 13 and 120.");
      return false;
    }

    return true;
  };

  const handleAddClient = async () => {
    if (!validateForm()) {
      return;
    }

    setSaving(true);

    try {
      // Hash the password using expo-crypto (SHA256)
      const passwordHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        formData.password.trim()
      );

      const { data, error } = await supabase.from("users").insert([
        {
          email: formData.email.toLowerCase().trim(),
          username: formData.username.trim(),
          password_hash: passwordHash,
          name: formData.name.trim(),
          contact_number: formData.contact_number.trim(),
          age: parseInt(formData.age),
          is_verified: false,
          is_blocked: false,
        },
      ]);

      if (error) {
        console.error("[CLIENTS] Error adding client:", error);
        
        if (error.code === "23505") {
          if (error.message.includes("email")) {
            Alert.alert("Error", "This email address is already registered.");
          } else if (error.message.includes("username")) {
            Alert.alert("Error", "This username is already taken.");
          } else {
            Alert.alert("Error", "A user with these details already exists.");
          }
        } else {
          Alert.alert(
            "Error",
            "Failed to add client. Please try again."
          );
        }
      } else {
        Alert.alert("Success", "Client account created successfully!");
        setAddModalVisible(false);
        resetForm();
        loadClients();
      }
    } catch (err) {
      console.error("[CLIENTS] Exception adding client:", err);
      Alert.alert("Error", "An unexpected error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      email: "",
      username: "",
      password: "",
      name: "",
      contact_number: "",
      age: "",
    });
    setShowPassword(false);
  };

  const handleCloseModal = () => {
    setAddModalVisible(false);
    resetForm();
  };

  const getFilteredClients = () => {
    let filtered = clients;

    if (searchTerm) {
      filtered = filtered.filter(
        (client) =>
          client.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          client.username?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered;
  };

  const toggleMenu = () => {
    const toValue = menuVisible ? -width * 0.8 : 0;
    Animated.timing(menuAnim, {
      toValue,
      duration: 300,
      useNativeDriver: true,
    }).start();
    setMenuVisible(!menuVisible);
  };

  const closeMenu = () => {
    if (menuVisible) {
      Animated.timing(menuAnim, {
        toValue: -width * 0.8,
        duration: 300,
        useNativeDriver: true,
      }).start();
      setMenuVisible(false);
    }
  };

  const filteredClients = getFilteredClients();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.backButton} onPress={onBack}>
              <Ionicons name="arrow-back" size={24} color="#1f2937" />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Clients</Text>
            </View>
            <TouchableOpacity
              style={styles.hamburgerButton}
              onPress={toggleMenu}
            >
              <View style={styles.hamburgerLine} />
              <View style={styles.hamburgerLine} />
              <View style={styles.hamburgerLine} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Stats Bar */}
      <View style={styles.statsBar}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{clients.length}</Text>
          <Text style={styles.statLabel}>Total Clients</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color="#6b7280"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, email, or username..."
          placeholderTextColor="#9ca3af"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Clients List */}
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onTouchStart={closeMenu}
      >
        <View style={styles.contentContainer}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#db2777" />
              <Text style={styles.loadingText}>Loading clients...</Text>
            </View>
          ) : filteredClients.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={64} color="#d1d5db" />
              <Text style={styles.emptyText}>No clients found</Text>
              <Text style={styles.emptySubtext}>
                No clients match your search criteria
              </Text>
            </View>
          ) : (
            filteredClients.map((client) => {
              const completedBookings = bookingCounts[client.email] || 0;

              return (
                <View key={client.id} style={styles.clientCard}>
                  <View style={styles.clientCardHeader}>
                    <View style={styles.clientCardLeft}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>
                          {client.name?.charAt(0).toUpperCase() || "U"}
                        </Text>
                      </View>
                      <View style={styles.clientInfo}>
                        <View style={styles.nameRow}>
                          <Text style={styles.clientName}>
                            {client.name || "N/A"}
                          </Text>
                          {client.is_verified && (
                            <View style={styles.verifiedBadge}>
                              <Ionicons
                                name="checkmark-circle"
                                size={16}
                                color="#10b981"
                              />
                            </View>
                          )}
                          {client.is_blocked && (
                            <View style={styles.blockedBadge}>
                              <Ionicons
                                name="lock-closed"
                                size={14}
                                color="#dc2626"
                              />
                            </View>
                          )}
                        </View>
                        <Text style={styles.clientEmail}>
                          {client.email || "N/A"}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.clientCardBody}>
                    <View style={styles.clientDetail}>
                      <Text style={styles.detailLabel}>Username</Text>
                      <Text style={styles.detailValue}>
                        {client.username || "N/A"}
                      </Text>
                    </View>
                    <View style={styles.clientDetail}>
                      <Text style={styles.detailLabel}>Contact</Text>
                      <Text style={styles.detailValue}>
                        {client.contact_number || "N/A"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.clientCardBody}>
                    <View style={styles.clientDetail}>
                      <Text style={styles.detailLabel}>Age</Text>
                      <Text style={styles.detailValue}>
                        {client.age || "N/A"}
                      </Text>
                    </View>
                    <View style={styles.clientDetail}>
                      <Text style={styles.detailLabel}>Joined</Text>
                      <Text style={styles.detailValue}>
                        {client.created_at
                          ? new Date(client.created_at).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )
                          : "N/A"}
                      </Text>
                    </View>
                    <View style={styles.clientDetail}>
                      <Text style={styles.detailLabel}>Bookings</Text>
                      <View style={styles.bookingsBadge}>
                        <Text style={styles.bookingsBadgeText}>
                          {completedBookings}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        client.is_blocked ? styles.unblockBtn : styles.blockBtn,
                      ]}
                      onPress={() =>
                        handleBlockUser(
                          client.id,
                          client.is_blocked,
                          client.name || "User"
                        )
                      }
                    >
                      <Ionicons
                        name={
                          client.is_blocked ? "lock-open-outline" : "lock-closed-outline"
                        }
                        size={16}
                        color="#fff"
                      />
                      <Text style={styles.actionBtnText}>
                        {client.is_blocked ? "Unblock" : "Block"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAddModalVisible(true)}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add Client Modal */}
      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalContainer}
        >
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Client</Text>
              <TouchableOpacity onPress={handleCloseModal}>
                <Ionicons name="close" size={28} color="#1f2937" />
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Email *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="example@email.com"
                  placeholderTextColor="#9ca3af"
                  value={formData.email}
                  onChangeText={(text) =>
                    setFormData({ ...formData, email: text })
                  }
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Username *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="username123"
                  placeholderTextColor="#9ca3af"
                  value={formData.username}
                  onChangeText={(text) =>
                    setFormData({ ...formData, username: text })
                  }
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Password *</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Min. 6 characters"
                    placeholderTextColor="#9ca3af"
                    value={formData.password}
                    onChangeText={(text) =>
                      setFormData({ ...formData, password: text })
                    }
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeIcon}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={22}
                      color="#6b7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Full Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="John Doe"
                  placeholderTextColor="#9ca3af"
                  value={formData.name}
                  onChangeText={(text) =>
                    setFormData({ ...formData, name: text })
                  }
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Contact Number *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="+63 912 345 6789"
                  placeholderTextColor="#9ca3af"
                  value={formData.contact_number}
                  onChangeText={(text) =>
                    setFormData({ ...formData, contact_number: text })
                  }
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Age *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="13-120"
                  placeholderTextColor="#9ca3af"
                  value={formData.age}
                  onChangeText={(text) =>
                    setFormData({ ...formData, age: text })
                  }
                  keyboardType="number-pad"
                />
              </View>

              <Text style={styles.formNote}>
                * All fields are required. Age must be between 13 and 120.
              </Text>
            </ScrollView>

            {/* Modal Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCloseModal}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                onPress={handleAddClient}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Add Client</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Menu Overlay */}
      {menuVisible && (
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={closeMenu}
        />
      )}

      {/* Side Menu */}
      <Animated.View
        style={[styles.sideMenu, { transform: [{ translateX: menuAnim }] }]}
      >
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>Admin Menu</Text>
        </View>

        <View style={styles.menuItems}>
          <TouchableOpacity style={styles.menuItem} onPress={onBack}>
            <Ionicons
              name="arrow-back"
              size={20}
              color="#1f2937"
              style={{ marginRight: 12 }}
            />
            <Text style={styles.menuItemText}>BACK TO DASHBOARD</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={closeMenu}>
            <Ionicons
              name="people-outline"
              size={20}
              color="#1f2937"
              style={{ marginRight: 12 }}
            />
            <Text style={styles.menuItemText}>CLIENTS</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}