import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function POST(request) {
  try {
    const usuarios = await request.json();
    
    if (!Array.isArray(usuarios) || usuarios.length === 0) {
      return NextResponse.json({ error: 'Formato inválido o lista vacía' }, { status: 400 });
    }

    let createdCount = 0;
    let errorCount = 0;
    let updatedPowersCount = 0;

    // --- PASO 1: CREACIÓN / VERIFICACIÓN DE USUARIOS ---
    for (const u of usuarios) {
      // Usamos || '' para asegurar que sean cadenas de texto vacías si no vienen
      const nombre = u['Nombre_Representante'] || u['nombre'] || '';
      const empresa = u['Nombre_Empresa'] || u['nombre_empresa'] || '';
      const nit = u['NIT'] || u['nit'] || '';
      const email = u['Email'] || u['email'];
      const password = u['Password'] || u['password'] || '123456';
      const coeficiente = u['Coeficiente'] || u['coeficiente'] || 1.00;
      const rol = u['Rol'] || u['rol'] || 'User';

      // --- CORRECCIÓN AQUÍ ---
      // Validamos que exista el Email Y (al menos un Nombre O una Empresa)
      // Si falta el email, O si faltan AMBOS nombres, entonces es un error.
      if (!email || (!nombre && !empresa)) {
        errorCount++;
        continue; // Saltamos al siguiente registro
      }

      try {
        const [existing] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [email]);
        
        if (existing.length === 0) {
            await pool.query(
                'INSERT INTO usuarios (nombre, nombre_empresa, nit, email, password, coeficiente, rol, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [nombre, empresa, nit, email, password, coeficiente, rol, 'Offline']
            );
            createdCount++;
        } else {
            // Usuario ya existe, no hacemos nada (o podrías actualizar datos aquí)
        }
      } catch (dbError) {
        console.error("Error insertando usuario:", dbError);
        errorCount++;
      }
    }

    // --- PASO 2: ASIGNACIÓN DE PODERES ---
    // (Esta parte queda igual, funciona bien)
    for (const u of usuarios) {
        const emailUsuario = u['Email'] || u['email'];
        const emailRepresentante = u['Email_Representante'] || u['email_representante'];

        if (emailUsuario && emailRepresentante && emailRepresentante.trim() !== '') {
            try {
                // 1. Buscamos el ID del representante basado en su email
                const [repData] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [emailRepresentante]);
                
                if (repData.length > 0) {
                    const idRepresentante = repData[0].id;
                    
                    // 2. Actualizamos el usuario para asignarle ese representante
                    if (emailUsuario !== emailRepresentante) {
                        await pool.query('UPDATE usuarios SET id_representante = ? WHERE email = ?', [idRepresentante, emailUsuario]);
                        updatedPowersCount++;
                    }
                }
            } catch (err) {
                console.error(`Error asignando poder de ${emailUsuario} a ${emailRepresentante}`, err);
            }
        } else if (emailUsuario) {
            // Limpieza opcional de poderes si viene vacío en el excel
             await pool.query('UPDATE usuarios SET id_representante = NULL WHERE email = ?', [emailUsuario]);
        }
    }

    return NextResponse.json({ 
        success: true, 
        created: createdCount, 
        errors: errorCount,
        powersUpdated: updatedPowersCount,
        message: `Proceso finalizado. Creados: ${createdCount}, Poderes Asignados: ${updatedPowersCount}`
    });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}