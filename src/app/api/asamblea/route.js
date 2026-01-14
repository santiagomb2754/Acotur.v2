import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
// --- AGREGA ESTO OBLIGATORIAMENTE ---
export const dynamic = 'force-dynamic';
export const revalidate = 0;
// -

export async function GET(request) { // <--- Agregamos 'request' aquí
  try {
    // 0. Obtener userId de la URL (si existe)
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

    // --- 4. CÁLCULO DEL PODER INDIVIDUAL (Si nos pasaron el userId) ---
    let myPower = 0;
    if (userId) {
        // A. Mi Coeficiente base
        const [me] = await pool.query('SELECT coeficiente FROM usuarios WHERE id = ?', [userId]);
        const myBase = parseFloat(me[0]?.coeficiente || 0);

        // B. Coeficiente de mis representados (Solo OFFLINE)
        // Si María está Online, su poder NO se suma al mío.
        const [others] = await pool.query(`
            SELECT SUM(coeficiente) as total 
            FROM usuarios 
            WHERE id_representante = ? AND estado = 'Offline'
        `, [userId]);
        const extraPower = parseFloat(others[0]?.total || 0);

        myPower = (myBase + extraPower).toFixed(4);
    }

    // 5. Votación Activa
    let activePoll = null;
    let results = { total: 0, opciones: {} };

    const [pollRows] = await pool.query('SELECT * FROM votaciones WHERE activa = 1 LIMIT 1');
    if (pollRows.length > 0) {
      activePoll = pollRows[0];
      activePoll.opciones = activePoll.opciones.split(','); 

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
      userPower: myPower // <--- Enviamos el poder calculado al frontend
    });

  } catch (error) {
    console.error("Error API Asamblea:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ... EL RESTO DEL ARCHIVO (POST) SE QUEDA IGUAL ...
export async function POST(request) {
    // ... tu código POST existente ...
    const body = await request.json();
    const { action } = body;
  
    try {
      if (action === 'update_config') {
        if (body.base) await pool.query('UPDATE configuracion SET quorum_base = ? WHERE id = 1', [body.base]);
        if (body.video !== undefined) await pool.query('UPDATE configuracion SET video_url = ? WHERE id = 1', [body.video]);
        return NextResponse.json({ success: true });
      }

      if (action === 'create_poll') {
        await pool.query('UPDATE votaciones SET activa = 0'); // Cerrar anteriores
        const opcionesStr = body.opciones.join(',');
        await pool.query('INSERT INTO votaciones (pregunta, opciones, activa) VALUES (?, ?, 1)', 
          [body.pregunta, opcionesStr]);
        return NextResponse.json({ success: true });
      }
  
      if (action === 'close_poll') {
        await pool.query('UPDATE votaciones SET activa = 0');
        return NextResponse.json({ success: true });
      }
  
      // --- LÓGICA DE VOTACIÓN CON PODERES ---
      if (action === 'vote') {
        const { pollId, userId, respuesta } = body;
  
        // 1. Verificar si ya votó
        const [existe] = await pool.query('SELECT id FROM votos WHERE votacion_id = ? AND usuario_id = ?', [pollId, userId]);
        if (existe.length > 0) return NextResponse.json({ error: 'Ya votaste' });
  
        // 2. Calcular el PESO del voto (Mi coeficiente + Los que me dieron poder)
        // OJO: Solo sumo el poder de mis representados si ellos NO están Online. 
        // Si María me dio poder pero se conectó hoy, su presencia revoca mi poder temporalmente.
        
        // Obtener mi coeficiente
        const [miData] = await pool.query('SELECT coeficiente FROM usuarios WHERE id = ?', [userId]);
        let miCoeficiente = parseFloat(miData[0]?.coeficiente || 0);
  
        // Obtener coeficientes de quienes represento (y que están Offline)
        const [representados] = await pool.query(`
          SELECT SUM(coeficiente) as total 
          FROM usuarios 
          WHERE id_representante = ? AND estado = 'Offline'
        `, [userId]);
  
        const poderAdicional = parseFloat(representados[0].total || 0);
        const pesoTotalVoto = miCoeficiente + poderAdicional;
  
        // 3. Registrar el voto con el peso acumulado
        await pool.query('INSERT INTO votos (votacion_id, usuario_id, respuesta, coeficiente) VALUES (?, ?, ?, ?)',
          [pollId, userId, respuesta, pesoTotalVoto]);
        
        return NextResponse.json({ success: true });
      }
  
      return NextResponse.json({ error: 'Acción no válida' });
  
    } catch (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    
  }