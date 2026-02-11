import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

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

    // 3. Quórum Global
    const [quorumResult] = await pool.query(`
      SELECT SUM(u.coeficiente) as total 
      FROM usuarios u
      LEFT JOIN usuarios rep ON u.id_representante = rep.id
      WHERE u.estado = 'Online' OR rep.estado = 'Online'
    `);
    
    const totalPresente = parseFloat(quorumResult[0].total) || 0;
    const base = parseFloat(config.quorum_base) || 100;
    const quorumPorcentaje = base > 0 ? (totalPresente / base) * 100 : 0;

    // 4. Poder Individual y Estado del Usuario
    let myPower = 0;
    let amIRepresented = false;
    let myStatus = { es_habilitado: 1, modo_asistencia: 'Virtual' }; // Default

    if (userId) {
        // Traemos datos básicos Y datos de asistencia
        const [me] = await pool.query(`
            SELECT u.coeficiente, u.id_representante, u.es_habilitado, a.modo_asistencia 
            FROM usuarios u
            LEFT JOIN asistencia a ON u.id = a.usuario_id
            WHERE u.id = ?
        `, [userId]);
        
        if (me.length > 0) {
            // Guardamos el estado para enviarlo al front
            myStatus.es_habilitado = me[0].es_habilitado;
            myStatus.modo_asistencia = me[0].modo_asistencia || 'Virtual'; // Default si no ha llenado

            if (me[0].id_representante) {
                myPower = 0;
                amIRepresented = true;
            } else {
                const myBase = parseFloat(me[0].coeficiente || 0);
                const [others] = await pool.query(`
                    SELECT SUM(coeficiente) as total 
                    FROM usuarios 
                    WHERE id_representante = ? 
                `, [userId]);
                
                const extraPower = parseFloat(others[0]?.total || 0);
                myPower = (myBase + extraPower).toFixed(2);
            }
        }
    }

    // 5. Votación
    let activePoll = null;
    let results = { total: 0, opciones: {} };

    // Solo buscamos votación si el usuario está habilitado (para ahorrar recursos) o para mostrar resultados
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
      userPower: myPower,
      amIRepresented,
      userInfo: myStatus // Enviamos info crítica al front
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
    
      if (action === 'update_presence') {
         const { userId, estado } = body;
         await pool.query('UPDATE usuarios SET estado = ?, ultimo_login = NOW() WHERE id = ?', [estado, userId]);
         return NextResponse.json({ success: true });
      }

      if (action === 'update_config') {
        if (body.base) await pool.query('UPDATE configuracion SET quorum_base = ? WHERE id = 1', [body.base]);
        if (body.video !== undefined) await pool.query('UPDATE configuracion SET video_url = ? WHERE id = 1', [body.video]);
        return NextResponse.json({ success: true });
      }

      if (action === 'create_poll') {
        const { pregunta, opciones, type } = body; // Añadido type
        const quorumInicio = await getCurrentQuorum(pool);
        const opcionesString = Array.isArray(opciones) ? opciones.join(',') : opciones;
        // Nota: Asegúrate de tener la columna 'type' en tu tabla votaciones si quieres persistirlo, 
        // o guarda el type en alguna parte. Por ahora lo tratamos genérico.
        // Si no tienes columna type en BD, el front ya maneja la lógica de visualización basándose en opciones.

        const [res] = await pool.query(
          'INSERT INTO votaciones (pregunta, opciones, activa, fecha, quorum_inicio, tipo) VALUES (?, ?, ?, NOW(), ?, ?)',
          [pregunta, opcionesString, 1, quorumInicio, type || 'unica']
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
  
        const [miData] = await pool.query('SELECT coeficiente, id_representante, es_habilitado FROM usuarios WHERE id = ?', [userId]);
        
        if (miData.length === 0) return NextResponse.json({ error: 'Usuario no encontrado' });

        // >>> NUEVO BLOQUEO: Usuario Inactivo <<<
        if (miData[0].es_habilitado === 0) {
             return NextResponse.json({ error: 'Usuario inhabilitado para votar.' });
        }

        if (miData[0].id_representante) {
            return NextResponse.json({ error: 'No tienes permiso para votar, has cedido tu poder.' });
        }

        let miCoeficiente = parseFloat(miData[0].coeficiente || 0);
  
        const [representados] = await pool.query(`
          SELECT SUM(coeficiente) as total 
          FROM usuarios 
          WHERE id_representante = ? 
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