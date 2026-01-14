import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { pool } from '@/lib/db'; // <--- 1. IMPORTANTE: Importamos la conexión a la BD
// --- AGREGA ESTO OBLIGATORIAMENTE ---
export const dynamic = 'force-dynamic';
export const revalidate = 0;
// -

const uploadDir = path.join(process.cwd(), 'public/uploads');

// 1. GET: Obtener lista de archivos físicos (para el panel de admin)
export async function GET() {
  try {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const files = fs.readdirSync(uploadDir);

    const fileStats = files.map(file => {
      const stats = fs.statSync(path.join(uploadDir, file));
      return {
        name: file,
        size: (stats.size / 1024).toFixed(2) + ' KB',
        date: stats.mtime.toLocaleDateString() + ' ' + stats.mtime.toLocaleTimeString()
      };
    });

    return NextResponse.json(fileStats);
  } catch (error) {
    return NextResponse.json({ error: 'Error leyendo carpeta' }, { status: 500 });
  }
}

// 2. DELETE: Borrar archivo y su referencia en BD
export async function DELETE(request) {
  try {
    const { filename } = await request.json();

    if (!filename) {
      return NextResponse.json({ error: 'Falta el nombre del archivo' }, { status: 400 });
    }

    const filePath = path.join(uploadDir, filename);

    // PASO A: Borrar el archivo físico del disco
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath); 
    }

    // PASO B: Borrar la referencia en la Base de Datos
    // Esto es necesario para que el archivo desaparezca de la "Sala Principal".
    // Si no hacemos esto, la Sala intentará mostrar un archivo que ya no existe.
    await pool.query('DELETE FROM documentos WHERE filename = ?', [filename]);

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Error al eliminar:", error);
    return NextResponse.json({ error: 'Error al eliminar' }, { status: 500 });
  }
}