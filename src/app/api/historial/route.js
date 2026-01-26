import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // 1. Obtener todas las votaciones cerradas
    const [votaciones] = await pool.query('SELECT * FROM votaciones WHERE activa = 0 ORDER BY id DESC');
    
    const historial = [];

    for (const v of votaciones) {
      // A. OBTENER RESUMEN (Lo que ya tenías)
      const [resultados] = await pool.query(
        'SELECT respuesta, SUM(coeficiente) as total FROM votos WHERE votacion_id = ? GROUP BY respuesta',
        [v.id]
      );

      // B. OBTENER DETALLE INDIVIDUAL (Nuevo: Cruce con usuarios para obtener nombres)
      // Usamos LEFT JOIN para traer el nombre del usuario o de la empresa
      const [votosIndividuales] = await pool.query(
        `SELECT v.respuesta, v.coeficiente, u.nombre, u.nombre_empresa 
         FROM votos v 
         LEFT JOIN usuarios u ON v.usuario_id = u.id 
         WHERE v.votacion_id = ?
         ORDER BY v.id ASC`, // Orden de llegada
        [v.id]
      );

      // Formatear resultados agrupados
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
        quorum_inicio: v.quorum_inicio,
        quorum_fin: v.quorum_fin,
        fecha_cierre: v.fecha_cierre,
        // Agregamos el detalle al objeto de respuesta
        detalles: votosIndividuales 
      });
    }

    return NextResponse.json(historial);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}