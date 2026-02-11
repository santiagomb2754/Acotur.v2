import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// GET: Obtener todos los usuarios
export async function GET() {
  try {
    const [rows] = await pool.query(`
        SELECT u.*, a.modo_asistencia 
        FROM usuarios u 
        LEFT JOIN asistencia a ON u.id = a.usuario_id 
        ORDER BY u.id ASC
    `);
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Crear un nuevo usuario
export async function POST(request) {
  try {
    const body = await request.json();
    const { nombre, nombre_empresa, nit, email, password, coeficiente, rol, id_representante } = body;

    const identificador = nombre || nombre_empresa;

    if (!identificador || !email || !password) {
      return NextResponse.json({ error: 'Debe ingresar al menos un Nombre o una Empresa, además del Email y Contraseña' }, { status: 400 });
    }

    await pool.query(
      'INSERT INTO usuarios (nombre, nombre_empresa, nit, email, password, coeficiente, rol, estado, id_representante, es_habilitado, registro_completado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)',
      [
        nombre || '', 
        nombre_empresa || '', 
        nit || '',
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
    const { id, nombre, nombre_empresa, nit, email, password, coeficiente, rol, id_representante, es_habilitado, modo_asistencia } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID de usuario requerido' }, { status: 400 });
    }

    const representanteFinal = id_representante ? id_representante : null;

    // 1. Actualizar datos de la tabla USUARIOS
    let query = 'UPDATE usuarios SET nombre = ?, nombre_empresa = ?, nit = ?, email = ?, coeficiente = ?, rol = ?, id_representante = ?, es_habilitado = ?';
    const params = [nombre || '', nombre_empresa || '', nit, email, coeficiente, rol, representanteFinal, es_habilitado];

    if (password && password.trim() !== '') {
      query += ', password = ?';
      params.push(password);
    } 
    
    query += ' WHERE id = ?';
    params.push(id);

    await pool.query(query, params);

    // 2. Actualizar Modo de Asistencia (CORREGIDO)
    // Solo intentamos actualizar si el valor es válido ('Virtual' o 'Presencial').
    // Si es "Sin Definir", lo ignoramos para evitar errores de ENUM en la BD.
    if (modo_asistencia === 'Virtual' || modo_asistencia === 'Presencial') {
        
        // Verificamos si existe registro en asistencia para este usuario
        const [existe] = await pool.query('SELECT id FROM asistencia WHERE usuario_id = ?', [id]);
        
        if (existe.length > 0) {
            // Si existe, actualizamos
            await pool.query('UPDATE asistencia SET modo_asistencia = ? WHERE usuario_id = ?', [modo_asistencia, id]);
        } else {
            // Si NO existe (el usuario nunca llenó el form), lo creamos manual como Admin
            // Insertamos datos mínimos requeridos para evitar error de campos NOT NULL
            await pool.query(
                `INSERT INTO asistencia (usuario_id, modo_asistencia, nombre_empresa, nit, email) 
                 VALUES (?, ?, ?, ?, ?)`, 
                [id, modo_asistencia, nombre_empresa || '', nit || '', email]
            );
            // Marcamos como completado para que no le salga el formulario al usuario
            await pool.query('UPDATE usuarios SET registro_completado = 1 WHERE id = ?', [id]);
        }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error PUT Usuario:", error); // Log para debug en servidor
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}