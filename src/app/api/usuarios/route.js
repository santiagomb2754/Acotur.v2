import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

// GET: Obtener todos los usuarios (incluyendo datos de asistencia para mostrar en tabla si se quisiera)
export async function GET() {
  try {
    // Unimos con asistencia para saber el modo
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

// POST: Crear usuario
export async function POST(request) {
  try {
    const body = await request.json();
    const { nombre, nombre_empresa, nit, email, password, coeficiente, rol, id_representante } = body;

    const identificador = nombre || nombre_empresa;

    if (!identificador || !email || !password) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 });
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

// PUT: Editar usuario (Incluye lógica para Habilitar/Deshabilitar y cambiar Modo)
export async function PUT(request) {
  try {
    const body = await request.json();
    const { id, nombre, nombre_empresa, nit, email, password, coeficiente, rol, id_representante, es_habilitado, modo_asistencia } = body;

    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 });

    const representanteFinal = id_representante ? id_representante : null;
    
    // Actualizar datos básicos usuario
    let query = 'UPDATE usuarios SET nombre=?, nombre_empresa=?, nit=?, email=?, coeficiente=?, rol=?, id_representante=?, es_habilitado=?';
    const params = [nombre||'', nombre_empresa||'', nit, email, coeficiente, rol, representanteFinal, es_habilitado];

    if (password && password.trim() !== '') {
        query += ', password=?';
        params.push(password);
    }
    
    query += ' WHERE id=?';
    params.push(id);

    await pool.query(query, params);

    // Actualizar Modo de Asistencia (Si cambia, actualizamos tabla asistencia)
    if (modo_asistencia) {
        // Verificamos si existe registro en asistencia
        const [existe] = await pool.query('SELECT id FROM asistencia WHERE usuario_id = ?', [id]);
        if (existe.length > 0) {
            await pool.query('UPDATE asistencia SET modo_asistencia = ? WHERE usuario_id = ?', [modo_asistencia, id]);
        } else {
            // Si el admin define el modo pero el usuario nunca llenó formulario, creamos registro dummy
            await pool.query('INSERT INTO asistencia (usuario_id, modo_asistencia) VALUES (?, ?)', [id, modo_asistencia]);
            await pool.query('UPDATE usuarios SET registro_completado = 1 WHERE id = ?', [id]);
        }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}