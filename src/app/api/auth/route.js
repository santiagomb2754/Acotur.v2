import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    // 1. Buscamos el usuario en la base de datos
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE email = ? AND password = ?', 
      [email, password]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Credenciales incorrectas' }, { status: 401 });
    }

    // 2. Si existe, devolvemos sus datos (sin el password por seguridad)
    const usuario = rows[0];
    const { password: _, ...userSinPassword } = usuario;

    return NextResponse.json(userSinPassword);

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}