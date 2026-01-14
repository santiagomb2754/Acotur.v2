import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic'; // Importante para evitar caché
export const revalidate = 0;

export async function GET() {
  try {
    // 1. Obtener todas las votaciones que NO están activas (historial)
    const [votaciones] = await pool.query('SELECT * FROM votaciones WHERE activa = 0 ORDER BY id DESC');

    const historial = [];

    // 2. Para cada votación, contar los votos
    for (const v of votaciones) {
      const [resultados] = await pool.query(
        'SELECT respuesta, SUM(coeficiente) as total FROM votos WHERE votacion_id = ? GROUP BY respuesta',
        [v.id]
      );

      // Formatear resultados
      const conteo = {};
      let totalVotos = 0;
      
      resultados.forEach(r => {
        const valor = parseFloat(r.total);
        conteo[r.respuesta] = valor;
        totalVotos += valor;
      });

      historial.push({
        id: v.id,
        pregunta: v.pregunta,
        fecha: v.fecha,
        resultados: conteo,
        total: totalVotos,
        
        // --- AQUÍ FALTABAN ESTOS DATOS ---
        quorum_inicio: v.quorum_inicio, // <--- Pasamos el valor de la DB
        quorum_fin: v.quorum_fin,       // <--- Pasamos el valor de la DB
        fecha_cierre: v.fecha_cierre    // <--- Pasamos la fecha de cierre
        // ---------------------------------
      });
    }

    return NextResponse.json(historial);

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}