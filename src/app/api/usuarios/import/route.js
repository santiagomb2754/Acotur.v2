import { NextResponse } from 'next/server';
import { pool } from '@/lib/db'; // Asegúrate que esta ruta a tu DB es correcta

export async function POST(request) {
  try {
    const usuarios = await request.json();
    
    if (!Array.isArray(usuarios) || usuarios.length === 0) {
      return NextResponse.json({ error: 'Formato inválido o lista vacía' }, { status: 400 });
    }

    let createdCount = 0;
    let errorCount = 0;

    // Procesamos cada usuario del excel
    for (const u of usuarios) {
      // Mapeamos los nombres de las columnas del Excel (pueden venir con mayúsculas o espacios) a las variables
      // Asegúrate que el Excel tenga estos headers: Nombre_Representante, Nombre_Empresa, NIT, Email, Password, Coeficiente, Rol
      
      const nombre = u['Nombre_Representante'] || u['nombre'];
      const empresa = u['Nombre_Empresa'] || u['nombre_empresa'] || '';
      const nit = u['NIT'] || u['nit'] || '';
      const email = u['Email'] || u['email'];
      const password = u['Password'] || u['password'] || '123456'; // Contraseña por defecto si viene vacía
      const coeficiente = u['Coeficiente'] || u['coeficiente'] || 1.00;
      const rol = u['Rol'] || u['rol'] || 'User';

      // Validación básica
      if (!nombre || !email) {
        errorCount++;
        continue; // Saltamos este registro si no tiene lo mínimo
      }

      try {
        // Verificamos si ya existe el email para no duplicar (Opcional: podrías hacer un UPDATE si existe)
        const [existing] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [email]);
        
        if (existing.length === 0) {
            await pool.query(
                'INSERT INTO usuarios (nombre, nombre_empresa, nit, email, password, coeficiente, rol, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [nombre, empresa, nit, email, password, coeficiente, rol, 'Offline']
            );
            createdCount++;
        } else {
            // Si ya existe, lo contamos como omitido/error o podríamos actualizarlo
            console.log(`Usuario omitido (ya existe): ${email}`);
            errorCount++;
        }
      } catch (dbError) {
        console.error("Error insertando usuario:", dbError);
        errorCount++;
      }
    }

    return NextResponse.json({ 
        success: true, 
        created: createdCount, 
        errors: errorCount,
        message: `Proceso finalizado. Creados: ${createdCount}, Omitidos/Errores: ${errorCount}`
    });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}