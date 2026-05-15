const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json()); // Permite receber dados no formato JSON

// Nosso "banco de dados" temporário
let books = [];

// ROTA 1: Buscar todos os livros
app.get('/livros', (req, res) => {
  res.json(books);
});

// ROTA 2: Adicionar um novo livro
app.post('/livros', (req, res) => {
  const newBook = { ...req.body, id: Date.now().toString() };
  books.push(newBook);
  res.status(201).json(newBook);
});

// ROTA 3: Editar um livro existente
app.put('/livros/:id', (req, res) => {
  const { id } = req.params;
  const index = books.findIndex(b => b.id === id);
  
  if (index !== -1) {
    books[index] = { ...books[index], ...req.body };
    res.json(books[index]);
  } else {
    res.status(404).json({ error: 'Livro não encontrado' });
  }
});

// ROTA 4: Deletar um livro
app.delete('/livros/:id', (req, res) => {
  const { id } = req.params;
  books = books.filter(b => b.id !== id);
  res.status(204).send();
});

// Inicia o servidor na porta 3000 (0.0.0.0 permite que o celular acesse)
app.listen(3000, '0.0.0.0', () => {
  console.log('🚀 Servidor rodando na porta 3000!');
});