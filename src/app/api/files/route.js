import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Definimos dónde están tus archivos. Normalmente en Next.js es 'public/uploads'
const uploadDir = path.join(process.cwd(), 'public/uploads');

// 1. GET: Obtener lista de archivos
export async function GET() {
  try {
    // Si la carpeta no existe, la creamos para que no de error
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const files = fs.readdirSync(uploadDir);

    // Mapeamos para obtener detalles útiles (nombre, tamaño)
    const fileStats = files.map(file => {
      const stats = fs.statSync(path.join(uploadDir, file));
      return {
        name: file,
        size: (stats.size / 1024).toFixed(2) + ' KB', // Convertir a KB
        date: stats.mtime.toLocaleDateString() + ' ' + stats.mtime.toLocaleTimeString()
      };
    });

    return NextResponse.json(fileStats);
  } catch (error) {
    return NextResponse.json({ error: 'Error leyendo carpeta' }, { status: 500 });
  }
}

// 2. DELETE: Borrar un archivo específico
export async function DELETE(request) {
  try {
    const { filename } = await request.json();

    if (!filename) {
      return NextResponse.json({ error: 'Falta el nombre del archivo' }, { status: 400 });
    }

    const filePath = path.join(uploadDir, filename);

    // Verificar si existe antes de borrar
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath); // <--- ESTO BORRA EL ARCHIVO FÍSICAMENTE
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 404 });
    }

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al eliminar' }, { status: 500 });
  }
}