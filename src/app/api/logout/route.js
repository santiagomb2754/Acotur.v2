import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function POST(request) {
  try {
    const body = await request.json();
    const { userId, action } = body;

    // CIERRE DE SESIÓN MASIVO (Expulsa a todos excepto a los administradores)
    if (action === 'logout_all') {
        await pool.query("UPDATE usuarios SET estado = 'Offline' WHERE rol != 'Admin' AND rol != 'admin'");
        return NextResponse.json({ success: true, message: 'Todos los usuarios fueron desconectados' });
    }

    // CIERRE DE SESIÓN INDIVIDUAL
    if (!userId) {
      return NextResponse.json({ error: 'Falta ID de usuario' }, { status: 400 });
    }

    await pool.query("UPDATE usuarios SET estado = 'Offline' WHERE id = ?", [userId]);

    return NextResponse.json({ success: true, message: 'Usuario desconectado' });

  } catch (error) {
    console.error("Error en Logout API:", error);
    return NextResponse.json({ error: 'Error al procesar el cierre de sesión' }, { status: 500 });
  }
}