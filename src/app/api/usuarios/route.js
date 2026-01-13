import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// GET: Obtener todos los usuarios
export async function GET() {
  try {
    const [rows] = await pool.query('SELECT * FROM usuarios ORDER BY id ASC');
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Crear un nuevo usuario
export async function POST(request) {
  try {
    const body = await request.json();
    // AÑADIDO: id_representante
    const { nombre, email, password, coeficiente, rol, id_representante } = body;

    if (!nombre || !email || !password) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
    }

    await pool.query(
      'INSERT INTO usuarios (nombre, email, password, coeficiente, rol, estado, id_representante) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        nombre, 
        email, 
        password, 
        coeficiente || 1.0000, 
        rol || 'User', 
        'Offline',
        id_representante || null // Si viene vacío, guardamos NULL
      ]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Eliminar usuario
export async function DELETE(request) {
  try {
    const body = await request.json();
    const { id } = body;
    // OJO: Si borras a alguien que es representante, la DB podría quejarse si no tienes configurado ON DELETE SET NULL, 
    // pero por ahora lo dejamos simple.
    await pool.query('DELETE FROM usuarios WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Editar un usuario existente
export async function PUT(request) {
  try {
    const body = await request.json();
    // AÑADIDO: id_representante
    const { id, nombre, email, password, coeficiente, rol, id_representante } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID de usuario requerido' }, { status: 400 });
    }

    // Convertimos id_representante vacío a null explícitamente
    const representanteFinal = id_representante ? id_representante : null;

    if (password && password.trim() !== '') {
      await pool.query(
        'UPDATE usuarios SET nombre = ?, email = ?, password = ?, coeficiente = ?, rol = ?, id_representante = ? WHERE id = ?',
        [nombre, email, password, coeficiente, rol, representanteFinal, id]
      );
    } else {
      await pool.query(
        'UPDATE usuarios SET nombre = ?, email = ?, coeficiente = ?, rol = ?, id_representante = ? WHERE id = ?',
        [nombre, email, coeficiente, rol, representanteFinal, id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}