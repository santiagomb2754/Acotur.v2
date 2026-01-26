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
    // Primero nos aseguramos de que TODOS los usuarios del Excel existan en la BD.
    for (const u of usuarios) {
      const nombre = u['Nombre_Representante'] || u['nombre'];
      const empresa = u['Nombre_Empresa'] || u['nombre_empresa'] || '';
      const nit = u['NIT'] || u['nit'] || '';
      const email = u['Email'] || u['email'];
      const password = u['Password'] || u['password'] || '123456';
      const coeficiente = u['Coeficiente'] || u['coeficiente'] || 1.00;
      const rol = u['Rol'] || u['rol'] || 'User';

      if (!nombre || !email) {
        errorCount++;
        continue;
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
            // Si ya existe, opcionalmente podríamos actualizar datos básicos aquí si quisieras
        }
      } catch (dbError) {
        console.error("Error insertando usuario:", dbError);
        errorCount++;
      }
    }

    // --- PASO 2: ASIGNACIÓN DE PODERES ---
    // Ahora que todos existen, recorremos de nuevo para asignar los representantes usando el Email.
    for (const u of usuarios) {
        const emailUsuario = u['Email'] || u['email'];
        // Buscamos la columna nueva en el excel
        const emailRepresentante = u['Email_Representante'] || u['email_representante'];

        if (emailUsuario && emailRepresentante && emailRepresentante.trim() !== '') {
            try {
                // 1. Buscamos el ID del representante basado en su email
                const [repData] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [emailRepresentante]);
                
                if (repData.length > 0) {
                    const idRepresentante = repData[0].id;
                    
                    // 2. Actualizamos el usuario para asignarle ese representante
                    // Evitamos que se vote a sí mismo en el excel por error
                    if (emailUsuario !== emailRepresentante) {
                        await pool.query('UPDATE usuarios SET id_representante = ? WHERE email = ?', [idRepresentante, emailUsuario]);
                        updatedPowersCount++;
                    }
                }
            } catch (err) {
                console.error(`Error asignando poder de ${emailUsuario} a ${emailRepresentante}`, err);
            }
        } else if (emailUsuario) {
            // Si en el excel la columna viene vacía, quitamos el poder (opcional, pero recomendado para limpiar)
            // Si prefieres que NO borre poderes existentes si la celda está vacía, borra este bloque else-if.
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