import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
// IMPORTANTE: Añadimos chown, chmod y stat a las importaciones
import { writeFile, mkdir, chown, chmod, stat } from 'fs/promises';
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

    // --- VALIDACIÓN ---
    if (!userId || !nombreEmpresa || !nombreRepresentante || !nit || !email || !celular || !modoAsistencia) {
        return NextResponse.json({ error: 'Faltan datos obligatorios.' }, { status: 400 });
    }

    // --- NO DUPLICADOS ---
    const [existe] = await pool.query('SELECT id FROM asistencia WHERE usuario_id = ?', [userId]);
    if (existe.length > 0) {
        await pool.query('UPDATE usuarios SET registro_completado = 1 WHERE id = ?', [userId]);
        return NextResponse.json({ success: true, message: 'El registro ya existía', modo: modoAsistencia });
    }

    // 2. Manejo de Archivos
    const files = formData.getAll('poderes');
    const savedFilePaths = [];

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    // --- TRUCO DE PERMISOS ---
    // Obtenemos la información de la carpeta uploads para saber quién es el dueño (acotur)
    let folderStats;
    try {
        folderStats = await stat(uploadDir);
    } catch (e) {
        console.error("No se pudieron leer stats de la carpeta", e);
    }

    if (files && files.length > 0) {
      for (const file of files) {
        if (file instanceof File && file.size > 0) { 
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            
            const safeName = file.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9.\-_]/g, '');
            const fileName = `PODER_${Date.now()}_${safeName}`;
            
            const filePath = path.join(uploadDir, fileName);
            await writeFile(filePath, buffer);
            
            // --- CORRECCIÓN AUTOMÁTICA DE DUEÑO (FIX ROOT PROBLEM) ---
            try {
                // 1. Asignamos permisos de lectura pública (644)
                await chmod(filePath, 0o644);
                
                // 2. Si pudimos leer el dueño de la carpeta, se lo asignamos al archivo
                // Esto cambia el dueño de 'root' a 'acotur' automáticamente
                if (folderStats) {
                    await chown(filePath, folderStats.uid, folderStats.gid);
                }
            } catch (permError) {
                console.error("Error asignando permisos:", permError);
                // No detenemos el proceso, pero queda logueado
            }
            
            savedFilePaths.push(`/uploads/${fileName}`);
        }
      }
    }

    // 3. Base de Datos
    await pool.query(
      `INSERT INTO asistencia 
      (usuario_id, nombre_empresa, nombre_representante, nit, email, celular, 
       nombre_asistente, cedula_asistente, celular_asistente, modo_asistencia, 
       archivos_poder, restricciones_alimentacion) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, nombreEmpresa, nombreRepresentante, nit, email, celular,
        nombreAsistente || '', cedulaAsistente || '', celularAsistente || '', modoAsistencia,
        savedFilePaths.join(','), restricciones || ''
      ]
    );

    // 4. Actualizar usuario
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