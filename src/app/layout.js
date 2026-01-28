'use client';
import "./globals.css";
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link'; 

export default function RootLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState(null);
  const [mounted, setMounted] = useState(false);
  
  const [timeActive, setTimeActive] = useState("00:00:00");

  // 1. Carga inicial del LocalStorage
  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem('usuario_asamblea');
    if (storedUser) {
      setUsuario(JSON.parse(storedUser));
    } else if (pathname !== '/login') {
      router.push('/login');
    }
  }, [pathname, router]);

  // 2. NUEVO: SINCRONIZADOR DE DATOS REALES (Evita que el tiempo se pegue)
  // Consulta la base de datos para asegurarse que 'ultimo_login' es el real y no el viejo del localStorage
  useEffect(() => {
    if (!usuario || !usuario.id) return;

    const fetchFreshData = async () => {
      try {
        const res = await fetch('/api/usuarios'); // Usamos el mismo endpoint que el admin para total sincronía
        if (res.ok) {
            const users = await res.json();
            const me = users.find(u => u.id === usuario.id);
            
            // Si hay datos nuevos en la BD (ej: nueva fecha login), actualizamos el estado local
            if (me && (me.ultimo_login !== usuario.ultimo_login || me.estado !== usuario.estado)) {
               setUsuario(prev => ({ ...prev, ...me }));
               // Opcional: mantener el localStorage fresco también
               localStorage.setItem('usuario_asamblea', JSON.stringify({ ...usuario, ...me }));
            }
        }
      } catch (error) {
        console.error("Error sincronizando usuario", error);
      }
    };

    // Ejecutamos inmediatamente al montar y luego cada 2 segundos
    fetchFreshData();
    const syncer = setInterval(fetchFreshData, 2000);

    return () => clearInterval(syncer);
  }, [usuario?.id, usuario?.ultimo_login, usuario?.estado]); 


  // 3. LÓGICA DEL CRONÓMETRO PERSONAL (Ahora usa los datos frescos del paso 2)
  useEffect(() => {
    let interval;
    if (usuario && usuario.ultimo_login && usuario.estado === 'Online') {
      interval = setInterval(() => {
        const start = new Date(usuario.ultimo_login).getTime();
        const now = new Date().getTime();
        const diff = now - start;

        if (diff >= 0) {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);

          const h = hours < 10 ? "0" + hours : hours;
          const m = minutes < 10 ? "0" + minutes : minutes;
          const s = seconds < 10 ? "0" + seconds : seconds;

          setTimeActive(`${h}:${m}:${s}`);
        } else {
            setTimeActive("00:00:00"); // Protección contra relojes desajustados
        }
      }, 1000); 
    } else {
        setTimeActive("00:00:00"); // Si no es online o no hay usuario, reset
    }
    return () => clearInterval(interval);
  }, [usuario]); // Se recalcula cuando 'usuario' se actualiza por el sincronizador

  const handleLogout = async () => {
    if (usuario && usuario.id) {
      try {
        await fetch('/api/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: usuario.id })
        });
      } catch (error) {
        console.error("Error avisando logout", error);
      }
    }
    localStorage.removeItem('usuario_asamblea');
    setUsuario(null);
    setTimeActive("00:00:00"); // Reset visual inmediato
    router.push('/login');
  };

  if (!mounted) return <html lang="es"><body></body></html>;

  if (pathname === '/login') {
    return (
      <html lang="es">
        <body className="bg-gray-900 font-sans h-screen flex justify-center items-center">
          {children}
        </body>
      </html>
    );
  }

  const isAdmin = usuario?.rol === 'Admin' || usuario?.rol === 'admin';
  const isActive = (path) => pathname === path ? "bg-[#2f3542] text-white border-l-4 border-blue-500" : "text-gray-400 hover:bg-[#2f3542] hover:text-white";

  return (
    <html lang="es">
      <body className="bg-gray-50 font-sans h-screen overflow-hidden flex">
        
        {/* --- SIDEBAR --- */}
        <aside className="w-64 bg-[#1e2129] text-gray-300 flex flex-col shadow-xl">
          <div className="h-16 flex items-center px-6 bg-[#181b21] border-b border-gray-700">
            <h1 className="text-white font-bold text-lg tracking-wide">Asamblea Acotur</h1>
          </div>
          
          <nav className="flex-1 py-6 px-3 space-y-2">
            
            <Link href="/" className={`flex items-center px-4 py-3 rounded-md transition-colors ${isActive('/')}`}>
              <span className="mr-3">🏛️</span> <span className="font-medium">Sala Principal</span>
            </Link>

            <Link href="/orden-dia" className={`flex items-center px-4 py-3 rounded-md transition-colors ${isActive('/orden-dia')}`}>
              <span className="mr-3">📅</span> <span className="font-medium">Orden del Día</span>
            </Link>

            {isAdmin && (
              <div className="pt-6 mt-4 border-t border-gray-700">
                <p className="px-4 text-xs font-bold text-gray-500 uppercase mb-2">Administrador</p>
                <Link href="/usuarios" className={`flex items-center px-4 py-3 rounded-md transition-colors ${isActive('/usuarios')}`}>
                  <span className="mr-3">⚙️</span> <span className="font-medium">Gestión Usuarios</span>
                </Link>
                <Link href="/historial" className={`flex items-center px-4 py-3 rounded-md transition-colors ${isActive('/historial')}`}>
                  <span className="mr-3">📊</span> <span className="font-medium">Historial Votos</span>
                </Link>
                <Link href="/documentos" className={`flex items-center px-4 py-3 rounded-md transition-colors ${isActive('/documentos')}`}>
                  <span className="mr-3">📂</span> <span className="font-medium">Gestión Archivos</span>
                </Link>
              </div>
            )}
          </nav>

        <div className="p-4 bg-[#181b21] border-t border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                  {(usuario?.nombre || usuario?.nombre_empresa || '?').charAt(0)}
                </div>
                <div className="overflow-hidden">
                  <p className="text-sm font-semibold text-white truncate">
                    {usuario?.nombre || usuario?.nombre_empresa || 'Usuario'}
                  </p>
                  
                  {/* Cronómetro del Usuario */}
                  <p className="text-xs text-green-400 flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full inline-block"></span> 
                    Online <span className="text-gray-400 ml-1 font-mono">({timeActive})</span>
                  </p>
                </div>
              </div>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white shadow-sm flex items-center justify-between px-8 border-b border-gray-200">
            <h2 className="text-xl font-bold text-blue-900">
              {pathname === '/' && '🏛️ Sala Virtual'}
              {pathname === '/orden-dia' && '📅 Orden del Día'} 
              {pathname === '/usuarios' && '👥 Gestión de Usuarios'}
              {pathname === '/historial' && '📜 Historial de Votaciones'}
              {pathname === '/documentos' && '📂 Archivos del Sistema'}
            </h2>
            <button onClick={handleLogout} className="text-red-600 border border-red-200 px-4 py-1 rounded hover:bg-red-50 text-sm font-medium transition">
              Cerrar Sesión
            </button>
          </header>
          
          <main className="flex-1 overflow-auto bg-gray-100 p-6">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}