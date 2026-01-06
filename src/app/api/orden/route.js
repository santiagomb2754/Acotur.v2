import { NextResponse } from 'next/server';
import { pool } from '@/lib/db'; // Asegúrate que esta ruta sea la correcta a tu db.js

// GET: Obtener todos los puntos
export async function GET() {
  try {
    const [rows] = await pool.query('SELECT * FROM orden_dia ORDER BY id ASC');
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Crear un nuevo punto
export async function POST(request) {
  try {
    const { descripcion } = await request.json();
    await pool.query('INSERT INTO orden_dia (descripcion) VALUES (?)', [descripcion]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Marcar como completado/pendiente
export async function PUT(request) {
  try {
    const { id, completado } = await request.json();
    await pool.query('UPDATE orden_dia SET completado = ? WHERE id = ?', [completado, id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Borrar un punto
export async function DELETE(request) {
  try {
    const { id } = await request.json();
    await pool.query('DELETE FROM orden_dia WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}