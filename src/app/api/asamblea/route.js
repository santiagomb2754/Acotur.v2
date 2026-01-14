import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// --- FUNCIÓN AUXILIAR ---
async function getCurrentQuorum(pool) {
  const [quorumResult] = await pool.query(`
      SELECT SUM(u.coeficiente) as total 
      FROM usuarios u
      LEFT JOIN usuarios rep ON u.id_representante = rep.id
      WHERE u.estado = 'Online' OR rep.estado = 'Online'
  `);
  
  const totalPresente = parseFloat(quorumResult[0].total) || 0;
  const [configRows] = await pool.query('SELECT quorum_base FROM configuracion WHERE id = 1');
  const base = configRows.length > 0 ? parseFloat(configRows[0].quorum_base) : 100;

  if (base === 0) return 0;
  return ((totalPresente / base) * 100).toFixed(2);
}

// --- GET ---
export async function GET(request) { 
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    // 1. Configuración
    const [configRows] = await pool.query('SELECT * FROM configuracion WHERE id = 1');
    const config = configRows[0] || { quorum_base: 100, video_url: '' };

    // 2. Documentos
    const [docs] = await pool.query('SELECT * FROM documentos ORDER BY fecha DESC');

    // 3. CÁLCULO DEL QUÓRUM GLOBAL
    const [quorumResult] = await pool.query(`
      SELECT SUM(u.coeficiente) as total 
      FROM usuarios u
      LEFT JOIN usuarios rep ON u.id_representante = rep.id
      WHERE u.estado = 'Online' OR rep.estado = 'Online'
    `);
    
    const totalPresente = parseFloat(quorumResult[0].total) || 0;
    const base = parseFloat(config.quorum_base) || 100;
    const quorumPorcentaje = base > 0 ? (totalPresente / base) * 100 : 0;

    // 4. CÁLCULO DEL PODER INDIVIDUAL
    let myPower = 0;
    if (userId) {
        const [me] = await pool.query('SELECT coeficiente FROM usuarios WHERE id = ?', [userId]);
        const myBase = parseFloat(me[0]?.coeficiente || 0);

        const [others] = await pool.query(`
            SELECT SUM(coeficiente) as total 
            FROM usuarios 
            WHERE id_representante = ? AND estado = 'Offline'
        `, [userId]);
        const extraPower = parseFloat(others[0]?.total || 0);

        // --- CAMBIO AQUÍ: toFixed(2) ---
        myPower = (myBase + extraPower).toFixed(2);
    }

    // 5. Votación Activa
    let activePoll = null;
    let results = { total: 0, opciones: {} };

    const [pollRows] = await pool.query('SELECT * FROM votaciones WHERE activa = 1 LIMIT 1');
    if (pollRows.length > 0) {
      activePoll = pollRows[0];
      activePoll.opciones = activePoll.opciones ? activePoll.opciones.split(',') : []; 

      const [votes] = await pool.query('SELECT respuesta, SUM(coeficiente) as suma FROM votos WHERE votacion_id = ? GROUP BY respuesta', [activePoll.id]);
      
      votes.forEach(v => {
        results.opciones[v.respuesta] = parseFloat(v.suma);
        results.total += parseFloat(v.suma);
      });
    }

    return NextResponse.json({
      quorum: quorumPorcentaje.toFixed(2),
      base: base,
      video: config.video_url,
      documents: docs,
      activePoll,
      results,
      userPower: myPower
    });

  } catch (error) {
    console.error("Error API Asamblea GET:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// --- POST ---
export async function POST(request) {
    try {
      const body = await request.json();
      const { action } = body;
    
      if (action === 'update_config') {
        if (body.base) await pool.query('UPDATE configuracion SET quorum_base = ? WHERE id = 1', [body.base]);
        if (body.video !== undefined) await pool.query('UPDATE configuracion SET video_url = ? WHERE id = 1', [body.video]);
        return NextResponse.json({ success: true });
      }

      if (action === 'create_poll') {
        const { pregunta, opciones } = body;
        const quorumInicio = await getCurrentQuorum(pool);
        const opcionesString = Array.isArray(opciones) ? opciones.join(',') : opciones;

        const [res] = await pool.query(
          'INSERT INTO votaciones (pregunta, opciones, activa, fecha, quorum_inicio) VALUES (?, ?, ?, NOW(), ?)',
          [pregunta, opcionesString, 1, quorumInicio]
        );
        return NextResponse.json({ success: true, id: res.insertId });
      }

      if (action === 'close_poll') {
        const quorumFin = await getCurrentQuorum(pool);
        await pool.query(
          'UPDATE votaciones SET activa = 0, quorum_fin = ?, fecha_cierre = NOW() WHERE activa = 1',
          [quorumFin]
        );
        return NextResponse.json({ success: true });
      }
    
      if (action === 'vote') {
        const { pollId, userId, respuesta } = body;
  
        const [existe] = await pool.query('SELECT id FROM votos WHERE votacion_id = ? AND usuario_id = ?', [pollId, userId]);
        if (existe.length > 0) return NextResponse.json({ error: 'Ya votaste' });
  
        const [miData] = await pool.query('SELECT coeficiente FROM usuarios WHERE id = ?', [userId]);
        let miCoeficiente = parseFloat(miData[0]?.coeficiente || 0);
  
        const [representados] = await pool.query(`
          SELECT SUM(coeficiente) as total 
          FROM usuarios 
          WHERE id_representante = ? AND estado = 'Offline'
        `, [userId]);
  
        const poderAdicional = parseFloat(representados[0].total || 0);
        const pesoTotalVoto = miCoeficiente + poderAdicional;
  
        await pool.query('INSERT INTO votos (votacion_id, usuario_id, respuesta, coeficiente) VALUES (?, ?, ?, ?)',
          [pollId, userId, respuesta, pesoTotalVoto]);
        
        return NextResponse.json({ success: true });
      }
  
      return NextResponse.json({ error: 'Acción no válida' });
  
    } catch (error) {
      console.error("Error API Asamblea POST:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
}