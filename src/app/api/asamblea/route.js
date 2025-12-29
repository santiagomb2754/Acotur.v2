import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function GET() {
  try {
    // 1. Configuración
    const [configRows] = await pool.query('SELECT * FROM configuracion WHERE id = 1');
    const config = configRows[0] || { quorum_base: 100, video_url: '' };

    // 2. Documentos
    const [docs] = await pool.query('SELECT * FROM documentos ORDER BY fecha DESC');

    // 3. CALCULO DEL QUÓRUM CORREGIDO
    // Solo sumamos el coeficiente de quienes tengan estado = 'Online'
    // IMPORTANTE: Asegúrate de que tu login pone 'Online' al entrar.
    const [usersResult] = await pool.query("SELECT SUM(coeficiente) as total FROM usuarios WHERE estado = 'Online'");
    
    // Si nadie está online, el total es 0 (evitamos null)
    const totalConectado = parseFloat(usersResult[0].total) || 0;
    
    const base = parseFloat(config.quorum_base) || 100;
    
    // Cálculo final
    const quorumPorcentaje = base > 0 ? (totalConectado / base) * 100 : 0;

    // 4. Votación Activa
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
      results
    });

  } catch (error) {
    console.error("Error API Asamblea:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Acciones Admin (Sin cambios, pero incluido para mantener el archivo completo)
export async function POST(request) {
  const body = await request.json();
  const { action } = body;

  try {
    if (action === 'update_config') {
      if (body.base) await pool.query('UPDATE configuracion SET quorum_base = ? WHERE id = 1', [body.base]);
      if (body.video !== undefined) await pool.query('UPDATE configuracion SET video_url = ? WHERE id = 1', [body.video]);
      return NextResponse.json({ success: true });
    }

    if (action === 'create_poll') {
      await pool.query('UPDATE votaciones SET activa = 0');
      const opcionesStr = body.opciones.join(',');
      await pool.query('INSERT INTO votaciones (pregunta, opciones, activa) VALUES (?, ?, 1)', 
        [body.pregunta, opcionesStr]);
      return NextResponse.json({ success: true });
    }

    if (action === 'close_poll') {
      await pool.query('UPDATE votaciones SET activa = 0');
      return NextResponse.json({ success: true });
    }

    if (action === 'vote') {
      const [existe] = await pool.query('SELECT id FROM votos WHERE votacion_id = ? AND usuario_id = ?', [body.pollId, body.userId]);
      if (existe.length > 0) return NextResponse.json({ error: 'Ya votaste' });

      const [u] = await pool.query('SELECT coeficiente FROM usuarios WHERE id = ?', [body.userId]);
      const coef = u[0]?.coeficiente || 0;

      await pool.query('INSERT INTO votos (votacion_id, usuario_id, respuesta, coeficiente) VALUES (?, ?, ?, ?)',
        [body.pollId, body.userId, body.respuesta, coef]);
      
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Acción no válida' });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}