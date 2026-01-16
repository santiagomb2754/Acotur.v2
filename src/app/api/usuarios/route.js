import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// GET: Obtener todos los usuarios (Sin cambios, el SELECT * ya traerá los nuevos campos)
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
    // AÑADIMOS nombre_empresa y nit AL DESTRUCTURING
    const { nombre, nombre_empresa, nit, email, password, coeficiente, rol, id_representante } = body;

    if (!nombre || !email || !password) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
    }

    await pool.query(
      // AÑADIMOS LAS COLUMNAS AQUI
      'INSERT INTO usuarios (nombre, nombre_empresa, nit, email, password, coeficiente, rol, estado, id_representante) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        nombre, 
        nombre_empresa || '', // Si viene vacío, guarda cadena vacía
        nit || '',            // Si viene vacío, guarda cadena vacía
        email, 
        password, 
        coeficiente || 1.00, 
        rol || 'User', 
        'Offline',
        id_representante || null 
      ]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Eliminar usuario (Sin cambios)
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
    // AÑADIMOS AQUI TAMBIEN
    const { id, nombre, nombre_empresa, nit, email, password, coeficiente, rol, id_representante } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID de usuario requerido' }, { status: 400 });
    }

    const representanteFinal = id_representante ? id_representante : null;

    if (password && password.trim() !== '') {
      await pool.query(
        // ACTUALIZAMOS LA QUERY CON LOS NUEVOS CAMPOS
        'UPDATE usuarios SET nombre = ?, nombre_empresa = ?, nit = ?, email = ?, password = ?, coeficiente = ?, rol = ?, id_representante = ? WHERE id = ?',
        [nombre, nombre_empresa, nit, email, password, coeficiente, rol, representanteFinal, id]
      );
    } else {
      await pool.query(
        // ACTUALIZAMOS LA QUERY SIN PASSWORD
        'UPDATE usuarios SET nombre = ?, nombre_empresa = ?, nit = ?, email = ?, coeficiente = ?, rol = ?, id_representante = ? WHERE id = ?',
        [nombre, nombre_empresa, nit, email, coeficiente, rol, representanteFinal, id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}