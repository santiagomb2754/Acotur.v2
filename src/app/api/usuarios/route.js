import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// GET: Obtener todos los usuarios
export async function GET() {
  try {
    // CAMBIO: Cambiamos 'DESC' por 'ASC' para que el ID 1 (Admin) salga primero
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
    const { nombre, email, password, coeficiente, rol } = body;

    // Validación básica
    if (!nombre || !email || !password) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
    }

    // Insertar en la BD
    await pool.query(
      'INSERT INTO usuarios (nombre, email, password, coeficiente, rol, estado) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre, email, password, coeficiente || 1.0000, rol || 'User', 'Offline']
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
    const { id, nombre, email, password, coeficiente, rol } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID de usuario requerido' }, { status: 400 });
    }

    // Lógica para la contraseña: Si viene vacía, NO la tocamos. Si viene llena, la actualizamos.
    if (password && password.trim() !== '') {
      // Actualizar TODO incluyendo contraseña
      await pool.query(
        'UPDATE usuarios SET nombre = ?, email = ?, password = ?, coeficiente = ?, rol = ? WHERE id = ?',
        [nombre, email, password, coeficiente, rol, id]
      );
    } else {
      // Actualizar SOLO datos, mantener contraseña antigua
      await pool.query(
        'UPDATE usuarios SET nombre = ?, email = ?, coeficiente = ?, rol = ? WHERE id = ?',
        [nombre, email, coeficiente, rol, id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}