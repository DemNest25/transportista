require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 3000;

// Pool de conexión a PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

app.use(express.json());

// Endpoint simple para probar que está vivo
app.get('/', (req, res) => {
  res.json({ mensaje: 'API Transportista funcionando' });
});

/*
 * 1) Registrar Conductor (POST)
 *    Recibe un JSON con:
 *    { nombre, apellido, licencia, telefono }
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
    res.status(201).json(rows[0]);
  } catch (err) {
    // licencia única
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'Ya existe un conductor con esa licencia'
      });
    }
    console.error(err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

/*
 * 2) Consulta Conductor (GET)
 *    GET /conductores/:licencia
 *    Devuelve los datos del conductor con esa licencia
 */
app.get('/conductores/:licencia', async (req, res) => {
  try {
    const { licencia } = req.params;

    const query = `
      SELECT * FROM conductores
      WHERE licencia = $1;
    `;
    const { rows } = await pool.query(query, [licencia]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Conductor no encontrado' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

/*
 * 3) Enlista Conductores (GET)
 *    GET /conductores
 *    Devuelve todos los conductores en un JSON
 */
app.get('/conductores', async (req, res) => {
  try {
    const query = `
      SELECT * FROM conductores
      ORDER BY id;
    `;
    const { rows } = await pool.query(query);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Arrancar servidor
app.listen(port, () => {
  console.log(`Servidor escuchando en puerto ${port}`);
});
