require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 3000;

// Middleware para leer JSON
app.use(express.json());

// Conexión a PostgreSQL (Render)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Endpoint simple de prueba
app.get('/', (req, res) => {
  res.json({ mensaje: 'API Transportista funcionando' });
});

/*
 * POST /conductores
 * Crea un conductor nuevo
 */
app.post('/conductores', async (req, res) => {
  try {
    const { nombre, apellido, licencia, telefono } = req.body;

    if (!nombre || !apellido || !licencia) {
      return res.status(400).json({
        error: 'nombre, apellido y licencia son obligatorios'
      });
    }

    const query = `
      INSERT INTO conductores (nombre, apellido, licencia, telefono)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;

    const values = [nombre, apellido, licencia, telefono || null];

    const { rows } = await pool.query(query, values);
    return res.status(201).json(rows[0]);

  } catch (err) {
    console.error('Error en POST /conductores:', err);

    // Licencia duplicada
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'Ya existe un conductor con esa licencia'
      });
    }

    return res.status(500).json({
      error: 'Error en el servidor',
      detalle: err.message      // para que veas el error real en Render
    });
  }
});

/*
 * GET /conductores
 * Lista todos los conductores
 */
app.get('/conductores', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM conductores ORDER BY id;'
    );
    res.json(rows);
  } catch (err) {
    console.error('Error en GET /conductores:', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

/*
 * GET /conductores/:licencia
 * Busca por licencia
 */
app.get('/conductores/:licencia', async (req, res) => {
  try {
    const { licencia } = req.params;
    const { rows } = await pool.query(
      'SELECT * FROM conductores WHERE licencia = $1;',
      [licencia]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Conductor no encontrado' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('Error en GET /conductores/:licencia:', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Arrancar servidor
app.listen(port, () => {
  console.log(`Servidor escuchando en puerto ${port}`);
});
