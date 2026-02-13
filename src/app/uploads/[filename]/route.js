import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request, { params }) {
  // --- CORRECCIÓN CLAVE ---
  // En tu versión de Next.js, 'params' es una promesa. Debemos esperarla.
  const resolvedParams = await params; 
  const { filename } = resolvedParams;

  if (!filename) {
    return NextResponse.json({ error: 'Nombre de archivo requerido' }, { status: 400 });
  }

  // 2. Buscamos el archivo FÍSICAMENTE en el disco (ignorando la caché de Next.js)
  const filePath = path.join(process.cwd(), 'public', 'uploads', filename);

  try {
    // Verificamos si existe en el disco
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'Archivo no encontrado en disco' }, { status: 404 });
    }

    // 3. Leemos el archivo
    const fileBuffer = fs.readFileSync(filePath);

    // 4. Determinamos el tipo de archivo MANUALMENTE
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'application/octet-stream';

    if (ext === '.pdf') contentType = 'application/pdf';
    else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
    else if (ext === '.png') contentType = 'image/png';
    else if (ext === '.doc' || ext === '.docx') contentType = 'application/msword';

    // 5. Devolvemos el archivo como respuesta directa
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': 'inline', // 'inline' para ver en navegador
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate', // No cachear
      },
    });

  } catch (error) {
    console.error("Error sirviendo archivo:", error);
    return NextResponse.json({ error: 'Error interno al leer archivo' }, { status: 500 });
  }
}