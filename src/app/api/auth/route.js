import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function POST(request) {
  try { 
    const { email, password } = await request.json();
    
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE email = ? AND password = ?', 
      [email, password]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Credenciales incorrectas' }, { status: 401 });
    }

    const usuario = rows[0];

    // --- CAMBIO AQUÍ: Guardamos NOW() en ultimo_login ---
    await pool.query(
      "UPDATE usuarios SET estado = 'Online', ultimo_login = NOW() WHERE id = ?", 
      [usuario.id]
    );

    const { password: _, ...userSinPassword } = usuario;
    userSinPassword.estado = 'Online';
    
    return NextResponse.json(userSinPassword);

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}