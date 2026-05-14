import React, { useState, useEffect, createContext, useContext } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- 1. CONTEXTO E PERSISTÊNCIA ---
const LibraryContext = createContext();

const LibraryProvider = ({ children }) => {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    loadBooks();
  }, []);

  const loadBooks = async () => {
    try {
      const storedBooks = await AsyncStorage.getItem('@books');
      if (storedBooks) {
        const parsed = JSON.parse(storedBooks);
        if (Array.isArray(parsed)) {
          const safeBooks = parsed.map(b => ({
            ...b,
            disponivel: b.disponivel === true || b.disponivel === 'true'
          }));
          setBooks(safeBooks);
        }
      }
    } catch (e) {
      console.error("Erro ao carregar livros", e);
    }
  };

  const saveBooks = async (newBooks) => {
    try {
      await AsyncStorage.setItem('@books', JSON.stringify(newBooks));
      setBooks(newBooks);
    } catch (e) {
      console.error("Erro ao salvar livros", e);
    }
  };

  const addBook = (book) => {
    const newBooks = [...books, { ...book, id: Date.now().toString() }];
    saveBooks(newBooks);
  };

  const editBook = (updatedBook) => {
    const newBooks = books.map(b => b.id === updatedBook.id ? updatedBook : b);
    saveBooks(newBooks);
  };

  const deleteBook = (id) => {
    const newBooks = books.filter(b => b.id !== id);
    saveBooks(newBooks);
  };

  const clearAllData = async () => {
    try {
      await AsyncStorage.removeItem('@books');
      setBooks([]);
      Alert.alert("Sucesso", "Banco de dados zerado com sucesso!");
    } catch (e) {
      console.error("Erro ao limpar dados", e);
    }
  };

  return (
    <LibraryContext.Provider value={{ books, addBook, editBook, deleteBook, clearAllData }}>
      {children}
    </LibraryContext.Provider>
  );
};

// --- 2. TELAS ---

// Tela de Listagem
const HomeScreen = ({ navigation }) => {
  const { books, deleteBook, clearAllData } = useContext(LibraryContext);
  const [filterAvailable, setFilterAvailable] = useState(false);

  const displayedBooks = filterAvailable ? books.filter(b => b.disponivel) : books;

  const confirmDelete = (id) => {
    Alert.alert("Remover", "Deseja excluir este livro?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", onPress: () => deleteBook(id), style: "destructive" }
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <TouchableOpacity style={styles.cardInfo} onPress={() => navigation.navigate('Detalhes', { book: item })}>
        <Text style={styles.title}>{item.titulo}</Text>
        <Text>{item.autor} - {item.anoPublicacao}</Text>
        <Text style={{ color: item.disponivel ? 'green' : 'red', fontWeight: 'bold', marginTop: 5 }}>
          {item.disponivel ? 'Disponível' : 'Indisponível'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => confirmDelete(item.id)} style={styles.deleteBtn}>
        <Text style={{ color: 'white', fontWeight: 'bold' }}>X</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Você pode apagar este botão de emergência depois se quiser deixar o app mais bonito para a entrega */}
      <TouchableOpacity style={styles.emergencyBtn} onPress={clearAllData}>
        <Text style={{ color: 'white', fontWeight: 'bold', textAlign: 'center' }}>LIMPAR BANCO DE DADOS (Zerar)</Text>
      </TouchableOpacity>

      <View style={styles.filterContainer}>
        <Text style={{ fontSize: 16 }}>Filtrar Disponíveis?</Text>
        <TouchableOpacity 
          style={[styles.toggleBtn, filterAvailable ? styles.toggleOn : styles.toggleOff]} 
          onPress={() => setFilterAvailable(!filterAvailable)}>
          <Text style={styles.toggleText}>{filterAvailable ? 'SIM' : 'NÃO'}</Text>
        </TouchableOpacity>
      </View>
      
      <FlatList
        data={displayedBooks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20}}>Nenhum livro cadastrado no momento.</Text>}
      />
      
      <Button title="Adicionar Novo Livro" onPress={() => navigation.navigate('Cadastro')} />
    </View>
  );
};

// Tela de Detalhes
const DetailsScreen = ({ route, navigation }) => {
  const { book } = route.params;
  const { editBook } = useContext(LibraryContext);
  const [isAvailable, setIsAvailable] = useState(book.disponivel);

  const toggleAvailability = () => {
    const newStatus = !isAvailable;
    setIsAvailable(newStatus);
    editBook({ ...book, disponivel: newStatus });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Título: {book.titulo}</Text>
      <Text style={styles.text}>Autor: {book.autor}</Text>
      <Text style={styles.text}>Ano de Publicação: {book.anoPublicacao}</Text>
      
      <View style={[styles.filterContainer, { marginTop: 20 }]}>
        <Text style={[styles.text, { fontWeight: 'bold', color: isAvailable ? 'green' : 'red', marginBottom: 0 }]}>
          Status: {isAvailable ? 'Disponível' : 'Indisponível'}
        </Text>
        <Button title="Alterar Status" onPress={toggleAvailability} />
      </View>

      <View style={{ marginTop: 30 }}>
        <Button title="Editar Informações" onPress={() => navigation.navigate('Cadastro', { book })} />
      </View>
    </View>
  );
};

// Tela de Cadastro/Edição
const FormScreen = ({ route, navigation }) => {
  const { addBook, editBook } = useContext(LibraryContext);
  const bookToEdit = route.params?.book;

  const [titulo, setTitulo] = useState(bookToEdit ? bookToEdit.titulo : '');
  const [autor, setAutor] = useState(bookToEdit ? bookToEdit.autor : '');
  const [anoPublicacao, setAnoPublicacao] = useState(bookToEdit ? bookToEdit.anoPublicacao : '');
  const [disponivel, setDisponivel] = useState(bookToEdit ? bookToEdit.disponivel : true);

  const handleSave = () => {
    if (!titulo || !autor || !anoPublicacao) {
      Alert.alert("Aviso", "Por favor, preencha todos os campos do livro.");
      return;
    }

    const bookData = { titulo, autor, anoPublicacao, disponivel: disponivel };

    if (bookToEdit) {
      editBook({ ...bookData, id: bookToEdit.id });
    } else {
      addBook(bookData);
    }
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <TextInput style={styles.input} placeholder="Título do Livro" value={titulo} onChangeText={setTitulo} />
      <TextInput style={styles.input} placeholder="Autor" value={autor} onChangeText={setAutor} />
      <TextInput style={styles.input} placeholder="Ano de Publicação" value={anoPublicacao} onChangeText={setAnoPublicacao} keyboardType="numeric" />
      
      <View style={styles.filterContainer}>
        <Text style={{ fontSize: 16 }}>Disponível para Empréstimo?</Text>
        <TouchableOpacity 
          style={[styles.toggleBtn, disponivel ? styles.toggleOn : styles.toggleOff]} 
          onPress={() => setDisponivel(!disponivel)}>
          <Text style={styles.toggleText}>{disponivel ? 'SIM' : 'NÃO'}</Text>
        </TouchableOpacity>
      </View>

      <View style={{ marginTop: 20 }}>
        <Button title="Salvar Livro" onPress={handleSave} color="#0066cc" />
      </View>
    </View>
  );
};

// --- 3. NAVEGAÇÃO ---
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <LibraryProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Acervo">
          <Stack.Screen name="Acervo" component={HomeScreen} />
          <Stack.Screen name="Detalhes" component={DetailsScreen} />
          <Stack.Screen name="Cadastro" component={FormScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </LibraryProvider>
  );
}

// --- 4. ESTILOS ---
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  card: { flexDirection: 'row', backgroundColor: '#fff', padding: 15, marginBottom: 10, borderRadius: 8, elevation: 2 },
  cardInfo: { flex: 1 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 5 },
  text: { fontSize: 16, marginBottom: 5 },
  deleteBtn: { backgroundColor: '#ff4444', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 15, borderRadius: 8, marginLeft: 10 },
  input: { backgroundColor: '#fff', padding: 10, marginBottom: 15, borderRadius: 8, borderWidth: 1, borderColor: '#ddd' },
  filterContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingVertical: 10, paddingHorizontal: 10, backgroundColor: '#fff', borderRadius: 8 },
  emergencyBtn: { backgroundColor: '#8b0000', padding: 12, borderRadius: 8, marginBottom: 15 },
  toggleBtn: { paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20, minWidth: 60, alignItems: 'center' },
  toggleOn: { backgroundColor: '#4CAF50' },
  toggleOff: { backgroundColor: '#9E9E9E' },
  toggleText: { color: 'white', fontWeight: 'bold' }
});