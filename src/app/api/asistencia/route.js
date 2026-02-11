import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(request) {
  try {
    const formData = await request.formData();
    
    // 1. Obtener campos de texto
    const userId = formData.get('userId');
    const nombreEmpresa = formData.get('nombre_empresa');
    const nombreRepresentante = formData.get('nombre_representante');
    const nit = formData.get('nit');
    const email = formData.get('email');
    const celular = formData.get('celular');
    const nombreAsistente = formData.get('nombre_asistente');
    const cedulaAsistente = formData.get('cedula_asistente');
    const celularAsistente = formData.get('celular_asistente');
    const modoAsistencia = formData.get('modo_asistencia');
    const restricciones = formData.get('restricciones');

    // --- VALIDACIÓN DE SEGURIDAD 1: DATOS OBLIGATORIOS ---
    // Esto evita que se creen filas con NULLs si el formulario llega vacío
    if (!userId || !nombreEmpresa || !nit || !email || !modoAsistencia) {
        return NextResponse.json({ error: 'Datos incompletos. No se puede guardar el registro.' }, { status: 400 });
    }

    // --- VALIDACIÓN DE SEGURIDAD 2: NO DUPLICADOS ---
    // Verificar si el usuario YA tiene un registro de asistencia para evitar repeticiones
    const [existe] = await pool.query('SELECT id FROM asistencia WHERE usuario_id = ?', [userId]);
    if (existe.length > 0) {
        // Si ya existe, actualizamos el estado del usuario por seguridad y retornamos éxito sin insertar de nuevo
        await pool.query('UPDATE usuarios SET registro_completado = 1 WHERE id = ?', [userId]);
        return NextResponse.json({ success: true, message: 'El registro ya existía', modo: modoAsistencia });
    }

    // 2. Manejo de Archivos (Poderes)
    const files = formData.getAll('poderes');
    const savedFilePaths = [];

    if (files && files.length > 0) {
      // Crear carpeta si no existe
      const uploadDir = path.join(process.cwd(), 'public/uploads/poderes');
      await mkdir(uploadDir, { recursive: true });

      for (const file of files) {
        if (file instanceof File && file.size > 0) { // Validamos que sea un archivo real
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            // Nombre único: timestamp_nombreoriginal (saneando espacios)
            const fileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
            const filePath = path.join(uploadDir, fileName);
            await writeFile(filePath, buffer);
            savedFilePaths.push(`/uploads/poderes/${fileName}`);
        }
      }
    }

    // 3. Guardar en Base de Datos (Tabla asistencia)
    await pool.query(
      `INSERT INTO asistencia 
      (usuario_id, nombre_empresa, nombre_representante, nit, email, celular, 
       nombre_asistente, cedula_asistente, celular_asistente, modo_asistencia, 
       archivos_poder, restricciones_alimentacion) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, nombreEmpresa, nombreRepresentante, nit, email, celular,
        nombreAsistente, cedulaAsistente, celularAsistente, modoAsistencia,
        savedFilePaths.join(','), restricciones
      ]
    );

    // 4. Actualizar estado del usuario
    await pool.query(
      `UPDATE usuarios SET registro_completado = 1 WHERE id = ?`,
      [userId]
    );

    return NextResponse.json({ success: true, modo: modoAsistencia });

  } catch (error) {
    console.error("Error en API Asistencia:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET: Obtener datos de asistencia de un usuario específico (Para el Admin)
export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) return NextResponse.json({ error: 'Falta userId' }, { status: 400 });

    try {
        const [rows] = await pool.query('SELECT * FROM asistencia WHERE usuario_id = ? ORDER BY id DESC LIMIT 1', [userId]);
        return NextResponse.json(rows[0] || {});
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}