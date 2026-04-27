import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

/**
 * Database initialization.
 * Expo recommends using SQLiteProvider + onInit for setup and migrations.
 */
import type { SQLiteDatabase } from 'expo-sqlite';

interface Student {
  id: number;
  name: string;
  student_number: string;
  email?: string;
  course?: string;
}

async function initializeDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      student_number TEXT NOT NULL,
      email TEXT,
      course TEXT
    );
  `);
}

export default function App() {
  return (
    <SQLiteProvider databaseName="students.db" onInit={initializeDatabase}>
      <SafeAreaView style={styles.safeArea}>
        <StudentScreen />
      </SafeAreaView>
    </SQLiteProvider>
  );
}


function StudentScreen() {
  const db = useSQLiteContext();
  const [students, setStudents] = useState<Student[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const [name, setName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');

  const loadStudents = useCallback(async () => {
    try {
      const rows = await db.getAllAsync(
        'SELECT * FROM students ORDER BY name ASC'
      );
      setStudents(rows as Student[]);
    } catch (error) {
      console.error('Failed to load students:', error);
      Alert.alert('Error', 'Could not load students.');
    }
  }, [db]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const resetForm = () => {
    setEditingStudent(null);
    setName('');
    setStudentNumber('');
    setEmail('');
    setCourse('');
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setName(student.name ?? '');
    setStudentNumber(student.student_number ?? '');
    setEmail(student.email ?? '');
    setCourse(student.course ?? '');
    setModalVisible(true);
  };

  const saveStudent = async () => {
    if (!name.trim() || !studentNumber.trim()) {
      Alert.alert('Validation', 'Name and student number are required.');
      return;
    }

    try {
      if (editingStudent) {
        await db.runAsync(
          `UPDATE students
           SET name = ?, student_number = ?, email = ?, course = ?
           WHERE id = ?`,
          name.trim(),
          studentNumber.trim(),
          email.trim(),
          course.trim(),
          editingStudent.id
        );
      } else {
        await db.runAsync(
          `INSERT INTO students (name, student_number, email, course)
           VALUES (?, ?, ?, ?)`,
          name.trim(),
          studentNumber.trim(),
          email.trim(),
          course.trim()
        );
      }

      setModalVisible(false);
      resetForm();
      await loadStudents();
    } catch (error) {
      console.error('Failed to save student:', error);
      Alert.alert('Error', 'Could not save student.');
    }
  };

  const confirmDeleteStudent = (student: Student) => {
    Alert.alert(
      'Delete Student',
      `Delete ${student.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await db.runAsync('DELETE FROM students WHERE id = ?', student.id);
              await loadStudents();
            } catch (error) {
              console.error('Failed to delete student:', error);
              Alert.alert('Error', 'Could not delete student.');
            }
          },
        },
      ]
    );
  };

  const renderStudent = ({ item }: { item: Student }) => (
    <View style={styles.card}>
      <Text style={styles.studentName}>{item.name}</Text>
      <Text style={styles.detail}>Student No: {item.student_number}</Text>
      <Text style={styles.detail}>Email: {item.email || '-'}</Text>
      <Text style={styles.detail}>Course: {item.course || '-'}</Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.button, styles.editButton]}
          onPress={() => openEditModal(item)}
        >
          <Text style={styles.buttonText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.deleteButton]}
          onPress={() => confirmDeleteStudent(item)}
        >
          <Text style={styles.buttonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Student Manager</Text>

      <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
        <Text style={styles.buttonText}>Add Student</Text>
      </TouchableOpacity>

      <FlatList
        data={students}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderStudent}
        contentContainerStyle={
          students.length === 0 ? styles.emptyListContainer : styles.listContainer
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No students yet. Add one.</Text>
        }
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingStudent ? 'Edit Student' : 'Add Student'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Name"
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder="Student Number"
              value={studentNumber}
              onChangeText={setStudentNumber}
            />

            <TextInput
              style={styles.input}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Course"
              value={course}
              onChangeText={setCourse}
            />

            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={saveStudent}
              >
                <Text style={styles.buttonText}>
                  {editingStudent ? 'Update' : 'Save'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f2f2f2',
  },
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: '#2563eb',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  listContainer: {
    paddingBottom: 24,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  studentName: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 6,
  },
  detail: {
    fontSize: 15,
    color: '#444',
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#0ea5e9',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
  },
  saveButton: {
    backgroundColor: '#16a34a',
  },
  cancelButton: {
    backgroundColor: '#6b7280',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
});