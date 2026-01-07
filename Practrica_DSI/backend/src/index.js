// index.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const pool = require('./db');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 3000;

// Configuración de CORS
const corsOptions = {
  origin: "http://localhost:5173",
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  credentials: true
};
app.use(cors(corsOptions));
app.use(bodyParser.json());

// --- RUTAS DE LOGIN ---

app.post('/login', async (req, res) => {
  const { cedula, clave } = req.body;
  try {
    const result = await pool.query('SELECT * FROM usuarios WHERE cedula = $1', [cedula]);
    if (result.rows.length === 0) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }

    const usuario = result.rows[0];
    const claveValida = await bcrypt.compare(clave, usuario.clave);

    if (!claveValida) {
      return res.status(401).json({ msg: 'Clave incorrecta' });
    }

    res.json({ 
      msg: 'Login exitoso', 
      user: { id: usuario.id, nombre: usuario.nombre, cedula: usuario.cedula } 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CRUD USUARIOS (Tabla: usuarios) ---

app.post('/usuarios', async (req, res) => {
  const { nombre, cedula, clave } = req.body; 
  try {
    const hashedClave = await bcrypt.hash(clave, 10);
    const result = await pool.query(
      'INSERT INTO usuarios (nombre, cedula, clave) VALUES ($1, $2, $3) RETURNING *',
      [nombre, cedula, hashedClave]
    );
    res.json({ msg: 'Usuario creado', user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/usuarios', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM usuarios');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/usuarios/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM usuarios WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).send('User not found');
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/usuarios/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, cedula } = req.body;
  try {
    await pool.query(
      'UPDATE usuarios SET nombre = $1, cedula = $2 WHERE id = $3',
      [nombre, cedula, id]
    );
    res.send('Usuario actualizado');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/usuarios/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM usuarios WHERE id = $1', [id]);
    res.send('Usuario eliminado');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CRUD MATERIAS (Antes llamado asignatura) ---

// Obtener todas las materias
app.get('/materias', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM materias');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Crear una materia
app.post('/materias', async (req, res) => {
  const { nombre, codigo, creditos } = req.body; 
  try {
    const result = await pool.query(
      'INSERT INTO materias (nombre, codigo, creditos) VALUES ($1, $2, $3) RETURNING *',
      [nombre, codigo, creditos || 0]
    );
    res.status(201).json({ msg: 'Materia creada', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Actualizar una materia
app.put('/materias/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, codigo, creditos } = req.body;
  try {
    const result = await pool.query(
      'UPDATE materias SET nombre = $1, codigo = $2, creditos = $3 WHERE id_asignatura = $4 RETURNING *',
      [nombre, codigo, creditos, id]
    );
    res.json({ msg: 'Materia actualizada', data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Eliminar una materia
app.delete('/materias/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Nota: Mantengo id_asignatura porque es el nombre de la columna en tu BD
    await pool.query('DELETE FROM materias WHERE id_asignatura = $1', [id]);
    res.json({ msg: 'Materia eliminada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ESTADÍSTICAS ---
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const result = await pool.query('SELECT COUNT(*) AS total FROM usuarios');
    const usuarios_totales = parseInt(result.rows[0].total, 10);
    res.json({
      usuarios_totales,
      ingresos_totales: usuarios_totales * 149.99,
      activos_hoy: 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));