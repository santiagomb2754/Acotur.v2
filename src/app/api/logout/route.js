import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function POST(request) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: 'Falta ID' }, { status: 400 });
    }

    // Actualizamos el estado a Offline
    await pool.query("UPDATE usuarios SET estado = 'Offline' WHERE id = ?", [userId]);

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error al cerrar sesión' }, { status: 500 });
  }
}