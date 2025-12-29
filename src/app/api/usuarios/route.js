import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function GET() {
  try {
    // Esta consulta trae todos los usuarios de tu tabla existente
    const [rows] = await pool.query('SELECT * FROM usuarios');
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json(
      { error: 'Error en base de datos: ' + error.message },
      { status: 500 }
    );
  }
}