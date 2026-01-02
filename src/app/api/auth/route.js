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

    // Usuario encontrado
    const usuario = rows[0];

    // --- CAMBIO IMPORTANTE AQUÍ ---
    // 2. Actualizamos su estado a 'Online' en la Base de Datos inmediatamente
    await pool.query("UPDATE usuarios SET estado = 'Online' WHERE id = ?", [usuario.id]);

    // 3. Preparamos los datos para devolver al navegador (sin password)
    const { password: _, ...userSinPassword } = usuario;
    
    // Forzamos que el objeto que se guarda en el navegador diga "Online" 
    // (para que el puntito verde salga de inmediato sin recargar)
    userSinPassword.estado = 'Online';

    return NextResponse.json(userSinPassword);

  } catch (error) {
    console.error(error); // Bueno para ver errores en la terminal
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}