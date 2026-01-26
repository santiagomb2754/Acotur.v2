import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// --- FUNCIÓN AUXILIAR (QUÓRUM) ---
// Esta la dejamos igual: cuenta si el dueño O el representante están online.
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

    // 4. CÁLCULO DEL PODER INDIVIDUAL (LÓGICA AJUSTADA)
    let myPower = 0;
    let amIRepresented = false; // Flag para saber si cedí mi poder

    if (userId) {
        // Obtenemos mis datos y vemos si tengo representante
        const [me] = await pool.query('SELECT coeficiente, id_representante FROM usuarios WHERE id = ?', [userId]);
        
        if (me.length > 0) {
            // SI TENGO REPRESENTANTE, MI PODER DE VOTO ES 0 (Aunque esté Online)
            if (me[0].id_representante) {
                myPower = 0;
                amIRepresented = true;
            } else {
                // SI SOY LIBRE O SOY REPRESENTANTE
                const myBase = parseFloat(me[0].coeficiente || 0);

                // Sumamos a TODOS los que me dieron poder (quitamos el "AND estado = 'Offline'")
                // Ahora Juan suma el poder de María aunque ella esté conectada.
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
      userPower: myPower,
      amIRepresented // Enviamos esto al front por si quieres mostrar un aviso tipo "Tu voto lo gestiona Juan"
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
    
      // --- ACTUALIZAR PRESENCIA ---
      if (action === 'update_presence') {
         const { userId, estado } = body;
         await pool.query('UPDATE usuarios SET estado = ?, ultimo_login = NOW() WHERE id = ?', [estado, userId]);
         return NextResponse.json({ success: true });
      }

      // --- CONFIGURACIÓN ---
      if (action === 'update_config') {
        if (body.base) await pool.query('UPDATE configuracion SET quorum_base = ? WHERE id = 1', [body.base]);
        if (body.video !== undefined) await pool.query('UPDATE configuracion SET video_url = ? WHERE id = 1', [body.video]);
        return NextResponse.json({ success: true });
      }

      // --- CREAR VOTACIÓN ---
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

      // --- CERRAR VOTACIÓN ---
      if (action === 'close_poll') {
        const quorumFin = await getCurrentQuorum(pool);
        await pool.query(
          'UPDATE votaciones SET activa = 0, quorum_fin = ?, fecha_cierre = NOW() WHERE activa = 1',
          [quorumFin]
        );
        return NextResponse.json({ success: true });
      }
    
      // --- VOTAR (AQUÍ ESTÁ EL FILTRO DE SEGURIDAD) ---
      if (action === 'vote') {
        const { pollId, userId, respuesta } = body;
  
        // 1. Verificar si ya votó
        const [existe] = await pool.query('SELECT id FROM votos WHERE votacion_id = ? AND usuario_id = ?', [pollId, userId]);
        if (existe.length > 0) return NextResponse.json({ error: 'Ya votaste' });
  
        // 2. Verificar datos del usuario (Coeficiente y Representante)
        const [miData] = await pool.query('SELECT coeficiente, id_representante FROM usuarios WHERE id = ?', [userId]);
        
        if (miData.length === 0) return NextResponse.json({ error: 'Usuario no encontrado' });

        // >>> BLOQUEO: Si tiene representante, NO puede votar <<<
        if (miData[0].id_representante) {
            return NextResponse.json({ error: 'No tienes permiso para votar, has cedido tu poder.' });
        }

        let miCoeficiente = parseFloat(miData[0].coeficiente || 0);
  
        // 3. Calcular Poder Total (Sumar representados IGNORANDO si están offline)
        // Quitamos el "AND estado = 'Offline'" para que Juan use el poder de María siempre
        const [representados] = await pool.query(`
          SELECT SUM(coeficiente) as total 
          FROM usuarios 
          WHERE id_representante = ? 
        `, [userId]);
  
        const poderAdicional = parseFloat(representados[0].total || 0);
        const pesoTotalVoto = miCoeficiente + poderAdicional;
  
        // 4. Registrar voto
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