import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // PREVENCIÓN DE ERROR 500: Primero creamos la columna por si la BD no la tiene
    try { await pool.query('ALTER TABLE votos ADD COLUMN poderes_ejercidos TEXT NULL'); } catch(e) {}

    const [votaciones] = await pool.query('SELECT * FROM votaciones WHERE activa = 0 ORDER BY id DESC');
    
    const historial = [];

    for (const v of votaciones) {
      const [resultados] = await pool.query(
        'SELECT respuesta, SUM(coeficiente) as total FROM votos WHERE votacion_id = ? GROUP BY respuesta',
        [v.id]
      );

      // --- MAGIA AQUÍ (COALESCE) ---
      // Si 'poderes_ejercidos' existe (foto congelada), la usa. 
      // Si es nula (votación vieja), hace la consulta antigua para no desaparecer los datos históricos.
      const [votosIndividuales] = await pool.query(
        `SELECT v.respuesta, v.coeficiente, u.nombre, u.nombre_empresa,
                COALESCE(v.poderes_ejercidos, (SELECT GROUP_CONCAT(COALESCE(NULLIF(r.nombre_empresa, ''), r.nombre) SEPARATOR ', ') FROM usuarios r WHERE r.id_representante = u.id)) as representados
         FROM votos v 
         LEFT JOIN usuarios u ON v.usuario_id = u.id 
         WHERE v.votacion_id = ?
         ORDER BY v.id ASC`, 
        [v.id]
      );

      const conteo = {};
      let totalVotos = 0;
      resultados.forEach(r => {
        const valor = parseFloat(r.total);
        conteo[r.respuesta] = valor;
        totalVotos += valor;
      });

      let planchas_data = null;
      let cociente = null;
      
      if (v.tipo === 'planchas') {
          const cargosTotales = v.cargos || 1;
          cociente = totalVotos > 0 ? (totalVotos / cargosTotales) : 0;
          planchas_data = {};
          let cargosAsignadosDirectos = 0;
          
          const opcionesList = v.opciones ? v.opciones.split(',') : [];

          opcionesList.forEach(op => {
              const votos = conteo[op] || 0;
              const directos = cociente > 0 ? Math.floor(votos / cociente) : 0;
              const residuo = cociente > 0 ? (votos - (directos * cociente)) : 0;
              
              planchas_data[op] = { directos, residuo, restos: 0, total_cargos: directos };
              cargosAsignadosDirectos += directos;
          });

          let cargosFaltantes = cargosTotales - cargosAsignadosDirectos;
          if (cargosFaltantes > 0 && cociente > 0) {
              const planchasOrdenadasPorResiduo = [...opcionesList].sort((a, b) => planchas_data[b].residuo - planchas_data[a].residuo);
              for (let i = 0; i < cargosFaltantes; i++) {
                  const planchaGanadora = planchasOrdenadasPorResiduo[i % planchasOrdenadasPorResiduo.length];
                  if (planchaGanadora) {
                      planchas_data[planchaGanadora].restos += 1;
                      planchas_data[planchaGanadora].total_cargos += 1;
                  }
              }
          }
      }

      historial.push({
        id: v.id,
        pregunta: v.pregunta,
        fecha: v.fecha,
        tipo: v.tipo, 
        cargos: v.cargos, 
        resultados: conteo,
        total: totalVotos,
        quorum_inicio: v.quorum_inicio,
        quorum_fin: v.quorum_fin,
        fecha_cierre: v.fecha_cierre,
        detalles: votosIndividuales,
        planchas_data, 
        cociente,
        proyectada: v.proyectada || 0 
      });
    }

    return NextResponse.json(historial);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}