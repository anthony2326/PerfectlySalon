import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { reportStyles as styles } from './ReportScreenStyles';
import supabase from '../../utils/supabase';

export default function ReportScreen({ onBack }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState({
    startDate: null,
    endDate: null,
  });
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempDateRange, setTempDateRange] = useState({
    startDate: null,
    endDate: null,
  });
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectingStart, setSelectingStart] = useState(true);

  // Fetch ALL appointments from Supabase
  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      try {
        console.log('Fetching ALL appointments...');

        const { data, error } = await supabase
          .from('appointments')
          .select('*')
          .eq('status', 'completed')
          .order('appointment_date', { ascending: false });

        console.log('Query result:', { data, error });

        if (error) {
          console.error('Supabase error:', error);
          Alert.alert('Error', `Error fetching data: ${error.message}`);
          setAppointments([]);
        } else {
          console.log('Successfully fetched appointments:', data);
          setAppointments(data || []);
        }
      } catch (error) {
        console.error('Catch error:', error);
        Alert.alert('Error', `Unexpected error: ${error.message}`);
        setAppointments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();

    // Real-time subscription
    const subscription = supabase
      .channel('appointments_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
        },
        (payload) => {
          console.log('Realtime change detected:', payload);
          fetchAppointments();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const filterAppointments = () => {
    let filtered = [...appointments];
    const today = new Date();

    switch (dateFilter) {
      case 'today':
        filtered = filtered.filter((apt) => {
          const aptDate = new Date(apt.appointment_date);
          return aptDate.toDateString() === today.toDateString();
        });
        break;
      case 'week':
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter((apt) => {
          const aptDate = new Date(apt.appointment_date);
          return aptDate >= weekAgo;
        });
        break;
      case 'month':
        const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter((apt) => {
          const aptDate = new Date(apt.appointment_date);
          return aptDate >= monthAgo;
        });
        break;
      case 'custom':
        if (customDateRange.startDate && customDateRange.endDate) {
          const startDate = new Date(customDateRange.startDate);
          const endDate = new Date(customDateRange.endDate);
          endDate.setHours(23, 59, 59, 999);
          
          filtered = filtered.filter((apt) => {
            const aptDate = new Date(apt.appointment_date);
            return aptDate >= startDate && aptDate <= endDate;
          });
        }
        break;
      default:
        break;
    }

    return filtered;
  };

  const filteredData = filterAppointments();

  const getTotalRevenue = () => {
    return filteredData.reduce((sum, apt) => sum + parseFloat(apt.total_amount || 0), 0);
  };

  const getAverageTransaction = () => {
    if (filteredData.length === 0) return 0;
    return getTotalRevenue() / filteredData.length;
  };

  const getPaymentMethodBreakdown = () => {
    const breakdown = {};
    filteredData.forEach((apt) => {
      if (breakdown[apt.payment_method]) {
        breakdown[apt.payment_method] += parseFloat(apt.total_amount || 0);
      } else {
        breakdown[apt.payment_method] = parseFloat(apt.total_amount || 0);
      }
    });
    return breakdown;
  };

  const getStylistBreakdown = () => {
    const breakdown = {};
    filteredData.forEach((apt) => {
      if (breakdown[apt.stylist]) {
        breakdown[apt.stylist].revenue += parseFloat(apt.total_amount || 0);
        breakdown[apt.stylist].count += 1;
      } else {
        breakdown[apt.stylist] = {
          revenue: parseFloat(apt.total_amount || 0),
          count: 1,
        };
      }
    });
    return breakdown;
  };

  const getServiceStats = () => {
    const serviceMap = {};

    filteredData.forEach((appointment) => {
      const services = Array.isArray(appointment.services) ? appointment.services : [];
      services.forEach((service) => {
        if (serviceMap[service.name]) {
          serviceMap[service.name].count += 1;
          serviceMap[service.name].revenue += parseFloat(service.price || 0);
        } else {
          serviceMap[service.name] = {
            name: service.name,
            count: 1,
            revenue: parseFloat(service.price || 0),
          };
        }
      });
    });

    return Object.values(serviceMap).sort((a, b) => b.revenue - a.revenue);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDateShort = (date) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleOpenDateModal = () => {
    setTempDateRange({
      startDate: customDateRange.startDate,
      endDate: customDateRange.endDate,
    });
    setCurrentMonth(new Date());
    setSelectingStart(true);
    setShowDateModal(true);
  };

  const handleDateSelect = (date) => {
    if (selectingStart) {
      setTempDateRange({ startDate: date, endDate: null });
      setSelectingStart(false);
    } else {
      if (date < tempDateRange.startDate) {
        Alert.alert('Invalid Range', 'End date must be after start date');
        return;
      }
      setTempDateRange({ ...tempDateRange, endDate: date });
    }
  };

  const handleApplyDateRange = () => {
    if (!tempDateRange.startDate || !tempDateRange.endDate) {
      Alert.alert('Invalid Range', 'Please select both start and end dates');
      return;
    }

    setCustomDateRange(tempDateRange);
    setDateFilter('custom');
    setShowDateModal(false);
  };

  const handleCancelDateModal = () => {
    setShowDateModal(false);
    setTempDateRange({
      startDate: null,
      endDate: null,
    });
    setSelectingStart(true);
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const isSameDay = (date1, date2) => {
    if (!date1 || !date2) return false;
    return date1.toDateString() === date2.toDateString();
  };

  const isInRange = (date) => {
    if (!tempDateRange.startDate || !tempDateRange.endDate || !date) return false;
    return date >= tempDateRange.startDate && date <= tempDateRange.endDate;
  };

  const changeMonth = (offset) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(newMonth.getMonth() + offset);
    setCurrentMonth(newMonth);
  };

  const exportToCSV = async () => {
    if (filteredData.length === 0) {
      Alert.alert('No Data', 'No data to export');
      return;
    }

    try {
      const csvData = filteredData.map((apt) => {
        const services = Array.isArray(apt.services) ? apt.services : [];
        const servicesStr = services.map((s) => s.name).join('; ');
        
        return {
          'Order Number': apt.order_number || '',
          Date: formatDate(apt.appointment_date),
          Time: apt.appointment_time || '',
          Client: apt.client_name || '',
          Email: apt.client_email || '',
          Phone: apt.client_phone || '',
          Stylist: apt.stylist || '',
          Services: servicesStr,
          'Payment Method': apt.payment_method || '',
          Amount: apt.total_amount || '0',
        };
      });

      const headers = Object.keys(csvData[0]);
      const csvContent = [
        headers.join(','),
        ...csvData.map((row) => 
          headers.map((h) => {
            const value = String(row[h] || '');
            if (value.includes(',') || value.includes('"') || value.includes('\n')) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
          }).join(',')
        ),
      ].join('\n');

      const fileName = `sales-report-${new Date().toISOString().split('T')[0]}.csv`;
      const fileUri = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const canShare = await Sharing.isAvailableAsync();
      
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Sales Report',
          UTI: 'public.comma-separated-values-text',
        });
      } else {
        Alert.alert(
          'Success', 
          `CSV file has been saved to:\n${fileUri}\n\nYou can find it in your device's file manager.`
        );
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', `Failed to export CSV: ${error.message}`);
    }
  };

  const paymentBreakdown = getPaymentMethodBreakdown();
  const stylistBreakdown = getStylistBreakdown();
  const serviceStats = getServiceStats();

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerContainer}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#1f2937" />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Sales Reports</Text>
            </View>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ec4899" />
          <Text style={styles.loadingText}>Loading reports...</Text>
        </View>
      </SafeAreaView>
    );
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
            <Text style={styles.headerTitle}>Sales Reports</Text>
            <Text style={styles.headerSubtitle}>
              {appointments.length} total appointments
            </Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Date Filter */}
        <View style={styles.filterSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.filterButton, dateFilter === 'all' && styles.filterButtonActive]}
              onPress={() => setDateFilter('all')}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  dateFilter === 'all' && styles.filterButtonTextActive,
                ]}
              >
                All Time
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterButton, dateFilter === 'today' && styles.filterButtonActive]}
              onPress={() => setDateFilter('today')}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  dateFilter === 'today' && styles.filterButtonTextActive,
                ]}
              >
                Today
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterButton, dateFilter === 'week' && styles.filterButtonActive]}
              onPress={() => setDateFilter('week')}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  dateFilter === 'week' && styles.filterButtonTextActive,
                ]}
              >
                Last 7 Days
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterButton, dateFilter === 'month' && styles.filterButtonActive]}
              onPress={() => setDateFilter('month')}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  dateFilter === 'month' && styles.filterButtonTextActive,
                ]}
              >
                Last 30 Days
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterButton, dateFilter === 'custom' && styles.filterButtonActive]}
              onPress={handleOpenDateModal}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  dateFilter === 'custom' && styles.filterButtonTextActive,
                ]}
              >
                Custom Range
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Summary Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            <View style={[styles.statCard, styles.statCardHalf, { backgroundColor: '#ecfdf5' }]}>
              <View style={styles.statIconContainer}>
                <Ionicons name="cash-outline" size={28} color="#10b981" />
              </View>
              <Text style={styles.statLabel}>Total Revenue</Text>
              <Text style={styles.statValue}>
                ₱{getTotalRevenue().toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </Text>
            </View>

            <View style={[styles.statCard, styles.statCardHalf, { backgroundColor: '#fce7f3' }]}>
              <View style={styles.statIconContainer}>
                <Ionicons name="calendar-outline" size={28} color="#ec4899" />
              </View>
              <Text style={styles.statLabel}>Completed</Text>
              <Text style={styles.statValue}>{filteredData.length}</Text>
            </View>
          </View>

          <View style={[styles.statCard, styles.statCardFull, { backgroundColor: '#ede9fe' }]}>
            <View style={styles.statIconContainer}>
              <Ionicons name="stats-chart-outline" size={28} color="#8b5cf6" />
            </View>
            <Text style={styles.statLabel}>Average Transaction</Text>
            <Text style={styles.statValue}>
              ₱{getAverageTransaction().toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        {/* Service Performance */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Service Performance</Text>
          {serviceStats.length === 0 ? (
            <Text style={styles.emptyMessage}>No service data available</Text>
          ) : (
            <View>
              {serviceStats.map((service, index) => (
                <View key={index} style={styles.serviceItem}>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{service.name}</Text>
                    <Text style={styles.serviceCount}>{service.count} bookings</Text>
                  </View>
                  <Text style={styles.serviceRevenue}>
                    ₱{service.revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Payment Method Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Method Breakdown</Text>
          {Object.keys(paymentBreakdown).length === 0 ? (
            <Text style={styles.emptyMessage}>No payment data available</Text>
          ) : (
            <View>
              {Object.entries(paymentBreakdown).map(([method, amount], index) => (
                <View key={index} style={styles.paymentItem}>
                  <View style={styles.paymentMethod}>
                    <Text style={styles.paymentIcon}>
                      {method === 'Cash' ? '💵' : method === 'Card' ? '💳' : '📱'}
                    </Text>
                    <Text style={styles.paymentMethodText}>{method}</Text>
                  </View>
                  <Text style={styles.paymentAmount}>
                    ₱{amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Stylist Performance */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Stylist Performance</Text>
          {Object.keys(stylistBreakdown).length === 0 ? (
            <Text style={styles.emptyMessage}>No stylist data available</Text>
          ) : (
            <View style={styles.stylistGrid}>
              {Object.entries(stylistBreakdown).map(([stylist, data], index) => (
                <View key={index} style={styles.stylistCard}>
                  <View style={styles.stylistAvatar}>
                    <Text style={styles.stylistAvatarText}>{stylist.charAt(0)}</Text>
                  </View>
                  <View style={styles.stylistInfo}>
                    <Text style={styles.stylistName}>{stylist}</Text>
                    <Text style={styles.stylistCount}>{data.count} appointments</Text>
                    <Text style={styles.stylistRevenue}>
                      ₱{data.revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Recent Transactions */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent Completed Appointments</Text>
          {filteredData.length === 0 ? (
            <Text style={styles.emptyMessage}>
              No completed appointments found for the selected period
            </Text>
          ) : (
            <View>
              {filteredData.slice(0, 10).map((appointment) => {
                const services = Array.isArray(appointment.services) ? appointment.services : [];
                return (
                  <View key={appointment.id} style={styles.transactionItem}>
                    <View style={styles.transactionHeader}>
                      <Text style={styles.orderNumber}>{appointment.order_number}</Text>
                      <Text style={styles.transactionAmount}>
                        ₱{parseFloat(appointment.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </Text>
                    </View>
                    <Text style={styles.transactionDate}>{formatDate(appointment.appointment_date)}</Text>
                    <Text style={styles.transactionClient}>{appointment.client_name}</Text>
                    <Text style={styles.transactionStylist}>Stylist: {appointment.stylist}</Text>
                    <View style={styles.servicesContainer}>
                      {services.map((service, idx) => (
                        <View key={idx} style={styles.serviceBadge}>
                          <Text style={styles.serviceBadgeText}>{service.name}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={styles.paymentBadge}>
                      <Text style={styles.paymentBadgeText}>{appointment.payment_method}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Custom Date Range Modal with Calendar */}
      <Modal
        visible={showDateModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCancelDateModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Date Range</Text>
            
            {/* Selected Dates Display */}
            <View style={styles.selectedDatesContainer}>
              <View style={styles.selectedDateBox}>
                <Text style={styles.selectedDateLabel}>Start Date</Text>
                <Text style={styles.selectedDateText}>
                  {tempDateRange.startDate ? formatDateShort(tempDateRange.startDate) : 'Select'}
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={20} color="#6b7280" />
              <View style={styles.selectedDateBox}>
                <Text style={styles.selectedDateLabel}>End Date</Text>
                <Text style={styles.selectedDateText}>
                  {tempDateRange.endDate ? formatDateShort(tempDateRange.endDate) : 'Select'}
                </Text>
              </View>
            </View>

            {/* Month Navigation */}
            <View style={styles.monthNavigation}>
              <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthButton}>
                <Ionicons name="chevron-back" size={24} color="#ec4899" />
              </TouchableOpacity>
              <Text style={styles.monthText}>
                {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Text>
              <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthButton}>
                <Ionicons name="chevron-forward" size={24} color="#ec4899" />
              </TouchableOpacity>
            </View>

            {/* Day Headers */}
            <View style={styles.dayHeaders}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <Text key={day} style={styles.dayHeaderText}>{day}</Text>
              ))}
            </View>

            {/* Calendar Grid */}
            <View style={styles.calendarGrid}>
              {getDaysInMonth(currentMonth).map((date, index) => {
                if (!date) {
                  return <View key={`empty-${index}`} style={styles.dayCell} />;
                }

                const isSelected = isSameDay(date, tempDateRange.startDate) || isSameDay(date, tempDateRange.endDate);
                const isInDateRange = isInRange(date);
                const isToday = isSameDay(date, new Date());

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dayCell,
                      isSelected && styles.dayCellSelected,
                      isInDateRange && !isSelected && styles.dayCellInRange,
                    ]}
                    onPress={() => handleDateSelect(date)}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isSelected && styles.dayTextSelected,
                        isToday && !isSelected && styles.dayTextToday,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Action Buttons */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={handleCancelDateModal}
              >
                <Text style={[styles.modalButtonText, styles.modalButtonTextCancel]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonApply]}
                onPress={handleApplyDateRange}
              >
                <Text style={[styles.modalButtonText, styles.modalButtonTextApply]}>
                  Apply
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}